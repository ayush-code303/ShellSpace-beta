package com.orailnoor.shellspace.runtime

import android.content.Context
import android.util.Log
import android.util.Base64
import java.io.File
import kotlin.concurrent.thread

/**
 * Real chroot-based Linux runtime for rooted Android devices.
 *
 * This runtime downloads a standard ARM64 Ubuntu rootfs, mounts the necessary
 * kernel filesystems via root access, and runs the desktop environment inside a
 * real chroot. X11 output is sent to the app's embedded LorieView X server
 * through a bind-mounted Unix socket.
 */
class ChrootRuntime(private val context: Context) {

    companion object {
        private const val TAG = "ChrootRuntime"
        private const val CHROOT_DE_MARKER = ".chroot_de_installed"

        // Ubuntu 24.04 ARM64 minimal rootfs
        const val ROOTFS_URL =
            "https://cdimage.ubuntu.com/ubuntu-base/releases/24.04/release/ubuntu-base-24.04.4-base-arm64.tar.gz"

        // DesktopActivity starts the chroot while MainActivity owns status and
        // stop controls, so the process handle must be shared app-wide.
        @Volatile private var sessionProcess: Process? = null
        @Volatile private var packageOperationCancelled = false
    }

    private val rootShell = RootShell(context)
    private val rootfsManager = RootfsManager(context)

    private val baseDir: File get() = context.filesDir
    private val rootfsDir: File get() = File(baseDir, "rootfs")
    private val tmpDir: File get() = File(baseDir, "tmp")
    private val x11HostDir: File get() = File(tmpDir, ".X11-unix")

    // ── Status ──

    fun hasRoot(): Boolean = rootShell.hasRoot()

    fun isRootfsReady(): Boolean = rootfsManager.isRootfsReady()

    fun getInstalledDistro(): String = rootfsManager.getInstalledDistro().ifEmpty {
        if (isRootfsReady()) "ubuntu" else ""
    }

    fun getInstalledDE(): String {
        val marker = File(rootfsDir, CHROOT_DE_MARKER)
        val recorded = runCatching {
            if (marker.isFile) marker.readText().trim() else ""
        }.getOrDefault("")
        if (recorded.isNotEmpty()) return recorded
        return when {
            File(rootfsDir, "usr/bin/startxfce4").exists() -> "xfce4"
            File(rootfsDir, "usr/bin/startlxqt").exists() || File(rootfsDir, "usr/bin/lxqt-session").exists() -> "lxqt"
            File(rootfsDir, "usr/bin/mate-session").exists() -> "mate"
            else -> ""
        }
    }

    fun isDesktopInstalled(): Boolean = getInstalledDE().isNotEmpty()

    fun isRunning(): Boolean = sessionProcess?.isAlive == true

    fun getRootfsPath(): String = rootfsDir.absolutePath

    fun getRootfsSizeMB(): Long = rootfsManager.getRootfsSizeMB()

    fun readLinuxClipboard(): String? = runCatching {
        val encoded = rootShell.exec(
            "chroot ${rootfsDir.absolutePath} /bin/bash -c " +
                shellQuote("DISPLAY=:0 timeout 3 xclip -selection clipboard -o 2>/dev/null | base64 -w0"),
        ).trim()
        if (encoded.isEmpty()) "" else String(Base64.decode(encoded, Base64.DEFAULT))
    }.getOrNull()

    fun writeLinuxClipboard(value: String): Boolean = runCatching {
        val encoded = Base64.encodeToString(value.toByteArray(), Base64.NO_WRAP)
        val exitCode = rootShell.exec(
            "chroot ${rootfsDir.absolutePath} /bin/bash -c " +
                shellQuote("printf %s ${shellQuote(encoded)} | base64 -d | DISPLAY=:0 timeout 3 xclip -selection clipboard -in"),
        ) {}
        exitCode == 0
    }.getOrDefault(false)

    fun getOptionalAppsStatus(): Map<String, Boolean> = mapOf(
        "firefox" to File(rootfsDir, "usr/bin/firefox").exists(),
        "code_oss" to (File(rootfsDir, "usr/bin/code").exists() || File(rootfsDir, "usr/bin/code-oss").exists()),
        "nodejs" to (File(rootfsDir, "usr/bin/node").exists() && File(rootfsDir, "usr/bin/npm").exists()),
        "imagemagick" to (File(rootfsDir, "usr/bin/convert").exists() || File(rootfsDir, "usr/bin/magick").exists()),
    )

    // ── Rootfs setup ──

    /**
     * Download the Ubuntu rootfs with progress callbacks.
     */
    fun downloadRootfs(distro: String = "ubuntu", onProgress: (Double, String) -> Unit) {
        val safeDistro = if (RootfsManager.DISTRO_URLS.containsKey(distro)) distro else "ubuntu"
        rootfsManager.downloadRootfs(safeDistro, onProgress)
    }

    /**
     * Extract the downloaded rootfs and configure it for chroot.
     */
    fun extractRootfs(onProgress: (Double, String) -> Unit) {
        rootfsManager.extractRootfs { progress, status ->
            onProgress(progress, status)
            if (progress == 1.0) {
                // Additional chroot-specific configuration
                configureChrootRootfs()
            }
        }
    }

    private fun configureChrootRootfs() {
        Log.i(TAG, "Applying chroot-specific rootfs configuration")

        // Ensure critical mount points exist
        listOf(
            "dev", "dev/pts", "dev/shm",
            "proc", "sys", "run",
            "tmp", "tmp/.X11-unix", "tmp/runtime-root",
            "root", "mnt/android", "mnt/sdcard"
        ).forEach {
            File(rootfsDir, it).mkdirs()
        }

        // Portable software-rendering profile. Android vendor GPU libraries do
        // not automatically become usable inside an Ubuntu chroot.
        File(rootfsDir, "etc/profile.d/shellspace-ha.sh").apply {
            parentFile?.mkdirs()
            writeText(
                """
                #!/bin/bash
                # ShellSpace portable graphics environment
                export DISPLAY=:0
                export XDG_RUNTIME_DIR=/tmp/runtime-root
                export XDG_SESSION_TYPE=x11
                export XDG_DATA_DIRS=/usr/share:/usr/local/share
                export XDG_CONFIG_DIRS=/etc/xdg

                # Conservative Mesa fallback that works across GPU vendors
                export LIBGL_ALWAYS_SOFTWARE=true
                export GALLIUM_DRIVER=llvmpipe
                export MESA_LOADER_DRIVER_OVERRIDE=llvmpipe

                # Disable accessibility bus spam
                export NO_AT_BRIDGE=1
                export GTK_A11Y=none

                # Locale
                export LANG=C.UTF-8
                export LC_ALL=C.UTF-8
                export LANGUAGE=C.UTF-8

                # Prompt
                export PS1='\[\033[01;32m\]shellspace\[\033[00m\]:\[\033[01;34m\]\w\[\033[00m\]\$ '
                """.trimIndent()
            )
        }




        // Make sure apt works without _apt sandbox user
        File(rootfsDir, "etc/apt/apt.conf.d/99-disable-sandbox").writeText("APT::Sandbox::User \"root\";\n")
        File(rootfsDir, "etc/apt/apt.conf.d/99-shellspace-reliability").writeText(
            "Acquire::Retries \"3\";\n" +
                    "Acquire::http::Timeout \"30\";\n" +
                    "Acquire::https::Timeout \"30\";\n" +
                    "DPkg::Lock::Timeout \"60\";\n"
        )

        Log.i(TAG, "Chroot rootfs configuration complete")
    }

    /**
     * Install the desktop environment and GPU drivers inside the chroot.
     */
    fun installDesktopEnvironment(
        desktopEnv: String = "xfce4",
        onProgress: (Double, String) -> Unit = { _, _ -> },
        onLog: (String) -> Unit = {}
    ) {
        if (!hasRoot()) {
            onProgress(-1.0, "Root access required for chroot mode")
            return
        }
        if (!isRootfsReady()) {
            onProgress(-1.0, "Rootfs not ready. Download and extract first.")
            return
        }

        thread(name = "chroot-de-install") {
            try {
                onProgress(0.0, "Mounting rootfs...")
                ensureMounts()

                onProgress(0.05, "Fixing Android network permissions...")
                execChroot("groupadd -g 3003 inet 2>/dev/null || true; usermod -a -G inet _apt 2>/dev/null || true; usermod -a -G inet root 2>/dev/null || true", onLog)

                onProgress(0.05, "Repairing interrupted packages...")
                execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)

                onProgress(0.05, "Updating package index...")
                if (execChroot("DEBIAN_FRONTEND=noninteractive apt-get update", onLog) != 0) {
                    throw IllegalStateException("Package index update failed")
                }

                onProgress(0.1, "Installing Android kernel compatibility...")
                if (!ensureCloseRangeCompatibility(onLog)) {
                    throw IllegalStateException("Android kernel compatibility setup failed")
                }

                onProgress(0.15, "Installing core tools...")
                if (!isPackageInstalled("x11-utils") || !isPackageInstalled("pulseaudio")) {
                    if (execChroot(
                        "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y --no-install-recommends " +
                                "locales ca-certificates wget curl dbus-x11 xclip x11-utils pulseaudio",
                        onLog
                    ) != 0) {
                        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
                        if (!isPackageInstalled("x11-utils")) throw IllegalStateException("Core package installation failed")
                    }
                }

                onProgress(0.2, "Installing Mesa GPU drivers...")
                if (!isPackageInstalled("mesa-vulkan-drivers")) {
                    if (execChroot(
                        "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y --no-install-recommends " +
                                "mesa-vulkan-drivers mesa-opencl-icd libgl1-mesa-dri libglx-mesa0 libgl1 vulkan-tools",
                        onLog
                    ) != 0) {
                        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
                        Log.w(TAG, "Mesa packages unavailable; desktop will use available software rendering")
                    }
                }

                onProgress(0.4, "Installing desktop environment...")
                val checkPkg = when (desktopEnv) {
                    "lxqt" -> "lxqt"
                    "mate" -> "mate-desktop-environment"
                    "kde" -> "plasma-desktop"
                    else -> "xfce4"
                }
                if (!isPackageInstalled(checkPkg)) {
                    val dePackages = when (desktopEnv) {
                        "lxqt" -> "lxqt qterminal pcmanfm-qt featherpad"
                        "mate" -> "mate-desktop-environment mate-terminal"
                        "kde" -> "plasma-desktop konsole dolphin"
                        else -> "xfce4 xfce4-terminal xfce4-whiskermenu-plugin thunar mousepad devilspie2"
                    }
                    if (execChroot(
                        "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y --no-install-recommends $dePackages",
                        onLog
                    ) != 0) {
                        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
                        if (!isPackageInstalled(checkPkg)) throw IllegalStateException("Desktop package installation failed")
                    }
                }

                onProgress(0.6, "Installing HiDPI icon theme...")
                if (!isPackageInstalled("papirus-icon-theme")) {
                    if (execChroot(
                        "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y --no-install-recommends " +
                                "papirus-icon-theme adwaita-icon-theme-full fonts-noto-core",
                        onLog
                    ) != 0) {
                        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
                        Log.w(TAG, "HiDPI icon theme install failed; will use default icons")
                    }
                }

                onProgress(0.8, "Installing Desktop Essentials tools...")
                if (!isPackageInstalled("htop")) {
                    val essentialsExit = execChroot(
                        "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y --no-install-recommends " +
                                "git nano htop wget curl python3 python3-pip openssh-client",
                        onLog
                    )
                    if (essentialsExit != 0) {
                        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
                        if (!isPackageInstalled("htop")) throw IllegalStateException("Desktop Essentials package installation failed")
                    }
                }

                onProgress(0.9, "Cleaning up...")
                execChroot("apt-get clean", onLog)

                File(rootfsDir, CHROOT_DE_MARKER).writeText("$desktopEnv\n")
                onProgress(1.0, "$desktopEnv installed in chroot")
                Log.i(TAG, "Desktop environment installation complete")
            } catch (e: Exception) {
                Log.e(TAG, "DE install failed", e)
                onProgress(-1.0, "Installation failed: ${e.message}")
            }
        }
    }

    fun installOptionalApp(
        appId: String,
        onProgress: (Double, String) -> Unit = { _, _ -> },
        onLog: (String) -> Unit = {},
    ): Boolean {
        if (!hasRoot() || !isDesktopInstalled()) return false
        if (getOptionalAppsStatus()[appId] == true) {
            onProgress(1.0, "Already installed")
            return true
        }

        return try {
            ensureMounts()
            onProgress(0.05, "Repairing interrupted packages...")
            execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)

            val command = when (appId) {
                "firefox" -> """
                    set -e
                    export DEBIAN_FRONTEND=noninteractive
                    apt-get install -y --no-install-recommends ca-certificates wget gpg
                    install -d -m 0755 /etc/apt/keyrings
                    wget -q https://packages.mozilla.org/apt/repo-signing-key.gpg -O /etc/apt/keyrings/packages.mozilla.org.asc
                    echo 'deb [signed-by=/etc/apt/keyrings/packages.mozilla.org.asc] https://packages.mozilla.org/apt mozilla main' > /etc/apt/sources.list.d/mozilla.list
                    printf 'Package: *\nPin: origin packages.mozilla.org\nPin-Priority: 1000\n' > /etc/apt/preferences.d/mozilla
                    apt-get update -y
                    apt-get install -y --no-install-recommends firefox
                """.trimIndent()
                "code_oss" -> """
                    set -e
                    export DEBIAN_FRONTEND=noninteractive
                    apt-get install -y --no-install-recommends ca-certificates wget gpg apt-transport-https
                    install -d -m 0755 /etc/apt/keyrings
                    wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor -o /etc/apt/keyrings/packages.microsoft.gpg
                    echo 'deb [arch=arm64 signed-by=/etc/apt/keyrings/packages.microsoft.gpg] https://packages.microsoft.com/repos/code stable main' > /etc/apt/sources.list.d/vscode.list
                    apt-get update -y
                    apt-get install -y --no-install-recommends code
                """.trimIndent()
                "nodejs" -> "DEBIAN_FRONTEND=noninteractive apt-get update -y && apt-get install -y --no-install-recommends nodejs npm"
                "imagemagick" -> "DEBIAN_FRONTEND=noninteractive apt-get update -y && apt-get install -y --no-install-recommends imagemagick"
                else -> return false
            }

            onProgress(0.25, "Installing optional application...")
            val exitCode = execChroot(command, onLog)
            if (exitCode != 0) throw IllegalStateException("Package manager exited with code $exitCode")
            onProgress(1.0, "Installation complete")
            true
        } catch (error: Exception) {
            Log.e(TAG, "Optional app installation failed: $appId", error)
            onProgress(-1.0, "Installation failed: ${error.message}")
            false
        }
    }

    // ── Session management ──

    /**
     * Start the chrooted desktop session.
     * The caller should ensure the X11 socket directory is mounted before this.
     */
    fun startSession(desktopEnv: String = "xfce4", width: Int = 1920, height: Int = 1080) {
        if (!hasRoot()) {
            Log.e(TAG, "Cannot start chroot session without root")
            return
        }
        if (!isRootfsReady()) {
            Log.e(TAG, "Rootfs not ready")
            return
        }
        if (isRunning()) {
            Log.w(TAG, "Chroot session already running")
            return
        }

        // Existing rootfs installations predate the compatibility library.
        // Build it once before starting XFCE so they do not need a reinstall.
        if (!ensureCloseRangeCompatibility()) {
            Log.e(TAG, "Cannot start chroot desktop: close_range compatibility setup failed")
            return
        }

        // The profile is staged in app storage (see installChrootXfceMobileProfile), so its
        // version marker lives there rather than in the root-owned chroot home.
        val upgradingXfceProfile = desktopEnv == "xfce4" &&
            XfceMobileProfile.needsInstall(File(context.cacheDir, "shellspace-xfce-profile/root"))
        if (desktopEnv == "xfce4") installChrootXfceMobileProfile()
        if (desktopEnv == "xfce4") {
            runCatching {
                syncAndroidLaunchers()
            }.onFailure { Log.w(TAG, "Android desktop launchers could not be refreshed", it) }
        }

        ensureMounts()
        bindX11Socket()

        if (!File(rootfsDir, "usr/bin/xclip").canExecute()) {
            Log.i(TAG, "Installing the chroot clipboard compatibility helper")
            val installed = execChroot(
                "DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends xclip",
                {},
            ) == 0
            if (!installed) Log.w(TAG, "Clipboard helper unavailable; clipboard sync will retry next session")
        }

        // Older installs predate the auto-maximize helper; try once while upgrading the profile.
        if (upgradingXfceProfile && !File(rootfsDir, "usr/bin/devilspie2").canExecute()) {
            Log.i(TAG, "Installing the window fitting helper")
            val installed = execChroot(
                "DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends devilspie2",
                {},
            ) == 0
            if (!installed) Log.w(TAG, "Window fitting helper unavailable; windows will keep their default size")
        }

        val deBin = when (desktopEnv) {
            "lxqt" -> "lxqt-session"
            "mate" -> "mate-session"
            "kde" -> "startplasma-x11"
            "xfce4" -> "startxfce4"
            else -> desktopEnv
        }

        val runScript = """
            # Standard FHS PATH (inherited Android PATH lacks /usr/bin)
            export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

            # Reset environment variables leaked from Android app
            export TMPDIR=/tmp
            export HOME=/root
            export PREFIX=/usr
            # This is a normal Ubuntu userspace, not the relocated native
            # Termux runtime.  Load only the glibc compatibility shim built
            # for this rooted Ubuntu filesystem.
            export LD_PRELOAD=/usr/local/lib/libshellspace-close-range.so

            # Source ShellSpace environment
            . /etc/profile.d/shellspace-ha.sh 2>/dev/null || true

            # Make sure X11 socket dir exists in case bind mount was late
            mkdir -p /tmp/.X11-unix

            # ── Wait for X server to be ready with the correct resolution ──
            # The LorieView X server may still be initializing when the chroot
            # process starts. Poll until the socket exists and xdpyinfo reports
            # the phone's scaled resolution instead of the 1280x1024 fallback.
            echo "DIAG: Waiting for X server on DISPLAY=:0 ..."
            for attempt in ${'$'}(seq 1 50); do
                if [ -e /tmp/.X11-unix/X0 ]; then
                    current_res=${'$'}(xdpyinfo 2>/dev/null | grep 'dimensions:' | awk '{print ${'$'}2}')
                    if [ -n "${'$'}current_res" ] && [ "${'$'}current_res" != "1280x1024" ]; then
                        echo "DIAG: X server ready at ${'$'}current_res"
                        break
                    fi
                fi
                sleep 0.1
            done

            echo "DIAG: Starting $desktopEnv in chroot on DISPLAY=:0 ..."

            # ── HiDPI configuration for phone screens ──
            # Set X resources: font DPI and cursor size
            cat > ~/.Xresources << 'XRES'
Xft.dpi: 140
Xft.antialias: 1
Xft.hinting: 1
Xft.hintstyle: hintslight
Xft.rgba: rgb
Xcursor.size: 32
XRES
            xrdb -merge ~/.Xresources 2>/dev/null || true
            xsetroot -cursor_name left_ptr 2>/dev/null || true

            # Force xrandr to refresh screen geometry so xfwm4 knows the
            # correct resolution for maximize calculations
            xrandr --auto 2>/dev/null || true

            # Disable GTK client-side decorations so all apps use xfwm4's
            # title bar (whose maximize button actually works on Xwayland)
            export GTK_CSD=0

            # Create a wrapper that starts the DE and applies settings after
            # xfconfd is running on the same D-Bus session
            DE_BIN="$deBin"
            cat > /tmp/shellspace-session.sh << SESSEOF
#!/bin/bash
# Apply HiDPI xfconf settings after xfconfd has started
(
    sleep 5
    if command -v xfconf-query >/dev/null 2>&1; then
        xfconf-query -c xsettings -p /Xft/DPI -s 140 -n -t int 2>/dev/null || true
        xfconf-query -c xsettings -p /Net/IconThemeName -s Papirus -n -t string 2>/dev/null || true
        xfconf-query -c xsettings -p /Gtk/FontName -s 'Sans 12' -n -t string 2>/dev/null || true
        xfconf-query -c xsettings -p /Gtk/CursorThemeSize -s 32 -n -t int 2>/dev/null || true
    fi
    # Refresh xrandr again after XFCE panels have loaded
    xrandr --auto 2>/dev/null || true
) &
exec ${'$'}DE_BIN
SESSEOF
            chmod +x /tmp/shellspace-session.sh

            # Start PulseAudio inside the chroot (with null-sink fallback) so browsers/media apps never stall.
            if command -v pulseaudio >/dev/null 2>&1; then
                pkill -9 -x pulseaudio >/dev/null 2>&1 || true
                timeout 5 pulseaudio --start --exit-idle-time=-1 >/dev/null 2>&1 || true
                if ! timeout 2 pactl list short sinks 2>/dev/null | grep -q .; then
                    timeout 2 pactl load-module module-null-sink sink_name=shellspace_null >/dev/null 2>&1 || true
                fi
            fi

            # dbus-run-session owns the one session bus for the desktop
            exec dbus-run-session -- /tmp/shellspace-session.sh
        """.trimIndent()

        Log.i(TAG, "Starting chroot session for $desktopEnv")

        // Launch via ProcessBuilder through su so we get a Process handle we can monitor.
        val su = rootShell.findSuPath() ?: return
        val fullCommand = "chroot ${rootfsDir.absolutePath} /bin/bash -c ${shellQuote(runScript)}"
        val startedSession = ProcessBuilder(su, "-c", fullCommand)
            .redirectErrorStream(true)
            .start()
        sessionProcess = startedSession

        Thread {
            try {
                val reader = startedSession.inputStream.bufferedReader()
                val buffer = CharArray(1024)
                var charsRead: Int
                while (reader.read(buffer).also { charsRead = it } != -1) {
                    Log.d(TAG, "CHROOT DESKTOP: " + String(buffer, 0, charsRead))
                }
            } catch (error: java.io.IOException) {
                Log.d(TAG, "Chroot desktop output stream closed")
            }
        }.start()
    }

    /** Wait until the chroot desktop shell has created its visible components. */
    fun waitForDesktopReady(desktopEnv: String = "xfce4", timeoutMs: Long = 45_000): Boolean {
        val processes = when (desktopEnv) {
            "lxqt" -> listOf("lxqt-session", "lxqt-panel")
            "mate" -> listOf("mate-session", "mate-panel")
            "kde" -> listOf("plasmashell")
            else -> listOf("xfdesktop", "xfce4-panel")
        }
        val deadline = System.currentTimeMillis() + timeoutMs
        while (System.currentTimeMillis() < deadline) {
            val check = processes.joinToString(" && ") { "pgrep -x '$it' >/dev/null" }
            val output = runCatching {
                rootShell.exec("chroot ${rootfsDir.absolutePath} /bin/bash -c ${shellQuote(check)}")
            }.getOrDefault("")
            if (!output.contains("not found", ignoreCase = true) &&
                processes.all { process ->
                    runCatching {
                        rootShell.exec(
                            "chroot ${rootfsDir.absolutePath} /usr/bin/pgrep -x ${shellQuote(process)}",
                        ).trim().isNotEmpty()
                    }.getOrDefault(false)
                }) {
                Thread.sleep(650)
                return true
            }
            Thread.sleep(150)
        }
        Log.w(TAG, "Timed out waiting for chroot $desktopEnv to paint its first desktop frame")
        return false
    }

    /**
     * Stage the profile as the app user, then copy it into the root-owned
     * Ubuntu filesystem through su.  apt makes /root and /usr root-owned, so
     * writing the profile directly from Kotlin fails on real rooted devices.
     */
    private fun installChrootXfceMobileProfile() {
        val stagingDir = File(context.cacheDir, "shellspace-xfce-profile")
        val stagingHome = File(stagingDir, "root")
        val stagingWallpaper = File(stagingDir, "ubuntu-touch.jpg")
        val sessionWallpaper = "/usr/share/backgrounds/shellspace/ubuntu-touch.jpg"

        val staged = XfceMobileProfile.install(
            context = context,
            homeDir = stagingHome,
            wallpaperFile = stagingWallpaper,
            wallpaperPathInSession = sessionWallpaper,
        )
        if (!staged) {
            Log.w(TAG, "Could not stage the XFCE mobile profile; starting with stock XFCE")
            return
        }

        val chrootHome = File(rootfsDir, "root")
        val chrootWallpaper = File(rootfsDir, sessionWallpaper.removePrefix("/"))
        val command = """
            set -e
            mkdir -p ${shellQuote(chrootHome.absolutePath)}
            mkdir -p ${shellQuote(chrootWallpaper.parentFile!!.absolutePath)}
            cp -f ${shellQuote(stagingWallpaper.absolutePath)} ${shellQuote(chrootWallpaper.absolutePath)}
            chmod 0644 ${shellQuote(chrootWallpaper.absolutePath)}
            cp -R ${shellQuote(File(stagingHome, ".config").absolutePath)} ${shellQuote(chrootHome.absolutePath)}
            chown -R 0:0 ${shellQuote(File(chrootHome, ".config").absolutePath)}
        """.trimIndent()

        try {
            rootShell.exec(command)
            if (!chrootWallpaper.exists()) {
                Log.w(TAG, "XFCE wallpaper was not copied into the chroot")
            }
        } catch (error: Exception) {
            Log.e(TAG, "Failed to install XFCE mobile profile into chroot", error)
        }
    }

    /**
     * Stage Android app/dock launchers in app-owned cache, then copy them into
     * root-owned /root inside the chroot via su.
     */
    fun syncAndroidLaunchers() {
        val pythonInRootfs = File(rootfsDir, "usr/bin/python3")
        val stagingRoot = File(context.cacheDir, "shellspace-xfce-profile")
        val stagingHome = File(stagingRoot, "root").apply { mkdirs() }
        val stagedPython = File(stagingRoot, "usr/bin/python3")

        AndroidAppBridge.syncLaunchers(
            context = context,
            homeDir = stagingHome,
            python = stagedPython,
            sessionRoot = stagingRoot,
            pythonAvailable = pythonInRootfs.canExecute(),
        )

        val chrootHome = File(rootfsDir, "root")
        val localDir = File(stagingHome, ".local")
        val configDir = File(stagingHome, ".config")
        val cmd = buildString {
            append("set -e\n")
            append("mkdir -p ${shellQuote(chrootHome.absolutePath)} ")
            append("${shellQuote(File(chrootHome, "Downloads").absolutePath)} ")
            append("${shellQuote(File(chrootHome, "Documents").absolutePath)} ")
            append("${shellQuote(File(chrootHome, "Pictures").absolutePath)}\n")
            if (localDir.isDirectory) {
                append("cp -R ${shellQuote(localDir.absolutePath)} ${shellQuote(chrootHome.absolutePath)}\n")
                append("chown -R 0:0 ${shellQuote(File(chrootHome, ".local").absolutePath)}\n")
            }
            if (configDir.isDirectory) {
                append("cp -R ${shellQuote(configDir.absolutePath)} ${shellQuote(chrootHome.absolutePath)}\n")
                append("chown -R 0:0 ${shellQuote(File(chrootHome, ".config").absolutePath)}\n")
            }
        }
        rootShell.exec(cmd)
    }

    /**
     * Android 5.4-derived kernels reject Ubuntu glibc's close_range() call
     * with EINVAL. GLib then cannot spawn any XFCE process. This tiny
     * glibc-side preload returns ENOSYS instead, so GLib uses its own safe
     * file-descriptor-walk fallback. It is only used inside the rooted Ubuntu
     * chroot; Termux's Android-native runtime is unaffected.
     */
    private fun ensureCloseRangeCompatibility(onLog: (String) -> Unit = {}): Boolean {
        val target = File(rootfsDir, "usr/local/lib/libshellspace-close-range.so")
        if (target.exists()) return true

        return try {
            val stagingDir = File(context.cacheDir, "shellspace-close-range").apply { mkdirs() }
            val stagedSource = File(stagingDir, "close_range_compat.c")
            context.assets.open("shellspace/close_range_compat.c").use { input ->
                stagedSource.outputStream().use(input::copyTo)
            }

            val sourceInRootfs = File(rootfsDir, "usr/local/src/shellspace/close_range_compat.c")
            rootShell.exec(
                "mkdir -p ${shellQuote(sourceInRootfs.parentFile!!.absolutePath)} && " +
                        "cp -f ${shellQuote(stagedSource.absolutePath)} ${shellQuote(sourceInRootfs.absolutePath)}"
            )

            onLog("Installing rooted-desktop compatibility support...\n")
            if (execChroot(
                    "DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends gcc libc6-dev",
                    onLog,
                ) != 0
            ) return false

            val buildCommand = """
                set -e
                mkdir -p /usr/local/lib /tmp/shellspace-close-range-build
                printf 'GLIBC_2.34 { global: close_range; };\n' > /tmp/shellspace-close-range-build/version.map
                gcc -shared -fPIC -O2 -Wl,--version-script=/tmp/shellspace-close-range-build/version.map -o /usr/local/lib/libshellspace-close-range.so /usr/local/src/shellspace/close_range_compat.c
                chmod 0644 /usr/local/lib/libshellspace-close-range.so
                rm -f /tmp/shellspace-close-range-build/version.map
                rmdir /tmp/shellspace-close-range-build
            """.trimIndent()
            val built = execChroot(buildCommand, onLog) == 0
            if (built) Log.i(TAG, "Installed rooted close_range compatibility library")
            built
        } catch (error: Exception) {
            Log.e(TAG, "Failed to build rooted close_range compatibility library", error)
            false
        }
    }

    /**
     * Stop the chroot session and unmount bind mounts.
     */
    fun stopSession() {
        Log.i(TAG, "Stopping chroot session...")
        sessionProcess?.let {
            try {
                it.destroyForcibly()
                it.waitFor()
            } catch (e: Exception) {
                Log.w(TAG, "Error stopping session: ${e.message}")
            }
        }
        sessionProcess = null
        unmountAll()
        Log.i(TAG, "Chroot session stopped")
    }

    // ── Mount handling ──

    /**
     * Ensure /dev, /proc, /sys, /dev/pts and tmpfs mounts are active.
     */
    fun ensureMounts() {
        if (!hasRoot()) return

        val mounts = rootShell.exec("mount").lines()
        fun isMounted(path: String): Boolean {
            val absolute = File(rootfsDir, path).absolutePath
            return mounts.any { it.contains(" on $absolute ") }
        }

        mountIfNeeded("/dev", "--bind /dev") { isMounted("dev") }
        mountIfNeeded("/dev/pts", "-t devpts devpts") { isMounted("dev/pts") }
        mountIfNeeded("/dev/shm", "-t tmpfs tmpfs") { isMounted("dev/shm") }
        mountIfNeeded("/proc", "--bind /proc") { isMounted("proc") }
        mountIfNeeded("/sys", "--bind /sys") { isMounted("sys") }
        mountIfNeeded("/run", "-t tmpfs tmpfs") { isMounted("run") }
        mountIfNeeded("/tmp", "-t tmpfs tmpfs") { isMounted("tmp") }

        // Fix missing symlinks in Android's /dev for chroot compatibility
        val devPath = File(rootfsDir, "dev").absolutePath
        rootShell.exec("ln -snf /proc/self/fd $devPath/fd")
        rootShell.exec("ln -snf /proc/self/fd/0 $devPath/stdin")
        rootShell.exec("ln -snf /proc/self/fd/1 $devPath/stdout")
        rootShell.exec("ln -snf /proc/self/fd/2 $devPath/stderr")

        // Create runtime dirs after tmpfs is mounted
        execChroot("mkdir -p /tmp/.X11-unix /tmp/runtime-root /root")

        // Refresh DNS — the phone's network may have changed since the
        // rootfs was first extracted, and package installs can clobber resolv.conf
        // Ubuntu makes resolv.conf a symlink to systemd; remove it first via su.
        val resolvConf = File(rootfsDir, "etc/resolv.conf").absolutePath
        rootShell.exec(
            "rm -f ${shellQuote(resolvConf)} && printf 'nameserver 8.8.8.8\\nnameserver 8.8.4.4\\nnameserver 1.1.1.1\\n' > ${shellQuote(resolvConf)} && chmod 0644 ${shellQuote(resolvConf)}",
        )
        Log.i(TAG, "Refreshed chroot resolv.conf")
    }

    private fun mountIfNeeded(relative: String, mountArgs: String, alreadyMounted: () -> Boolean) {
        if (alreadyMounted()) return
        val target = File(rootfsDir, relative).absolutePath
        try {
            rootShell.exec("mkdir -p $target && mount $mountArgs $target")
            Log.i(TAG, "Mounted $target")
        } catch (e: Exception) {
            Log.w(TAG, "Failed to mount $target: ${e.message}")
        }
    }

    /**
     * Bind-mount the host X11 socket directory into the chroot.
     */
    fun bindX11Socket() {
        if (!hasRoot()) return
        x11HostDir.mkdirs()
        val chrootX11 = File(rootfsDir, "tmp/.X11-unix").absolutePath
        val hostX11 = x11HostDir.absolutePath

        // If already mounted, leave it
        val mounts = rootShell.exec("mount").lines()
        if (mounts.any { it.contains(" on $chrootX11 ") }) return

        rootShell.exec("mkdir -p $chrootX11 && mount --bind $hostX11 $chrootX11")
        Log.i(TAG, "Bound X11 socket: $hostX11 -> $chrootX11")
    }

    /**
     * Unmount all ShellSpace-related mounts.
     */
    fun unmountAll() {
        if (!hasRoot()) return
        val mounts = rootShell.exec("mount").lines()
        val targets = listOf(
            File(rootfsDir, "tmp/.X11-unix").absolutePath,
            File(rootfsDir, "dev/pts").absolutePath,
            File(rootfsDir, "dev/shm").absolutePath,
            File(rootfsDir, "dev").absolutePath,
            File(rootfsDir, "proc").absolutePath,
            File(rootfsDir, "sys").absolutePath,
            File(rootfsDir, "run").absolutePath,
            File(rootfsDir, "tmp").absolutePath
        )
        // Unmount in reverse order, be tolerant of busy mounts
        targets.reversed().forEach { target ->
            if (mounts.any { it.contains(" on $target ") }) {
                try {
                    rootShell.exec("umount -l $target 2>/dev/null || umount $target 2>/dev/null || true")
                    Log.i(TAG, "Unmounted $target")
                } catch (e: Exception) {
                    Log.w(TAG, "Failed to unmount $target: ${e.message}")
                }
            }
        }
    }

    // ── Command execution inside chroot ──

    private fun getPreloadEnv(): String {
        return if (File(rootfsDir, "usr/local/lib/libshellspace-close-range.so").exists()) {
            "export LD_PRELOAD=/usr/local/lib/libshellspace-close-range.so; "
        } else {
            ""
        }
    }

    /**
     * Execute a command inside the chroot as root.
     */
    fun executeCommand(command: String, onOutput: ((String) -> Unit)? = null): String {
        if (!hasRoot()) return "Error: root access required"
        val wrapped = "${getPreloadEnv()}export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin; $command"
        return if (onOutput != null) {
            val code = rootShell.exec("chroot ${rootfsDir.absolutePath} /bin/bash -c ${shellQuote(wrapped)}") { chunk ->
                onOutput(chunk)
            }
            "Exit code: $code"
        } else {
            rootShell.exec("chroot ${rootfsDir.absolutePath} /bin/bash -c ${shellQuote(wrapped)}")
        }
    }

    fun interruptCommand() {
        rootShell.interruptActive()
    }

    private fun execChroot(command: String, onLog: (String) -> Unit = {}): Int {
        val wrapped = "${getPreloadEnv()}export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin; $command"
        val output = rootShell.exec("chroot ${rootfsDir.absolutePath} /bin/bash -c ${shellQuote(wrapped)}") { chunk ->
            Log.d(TAG, "execChroot: ${chunk.trimEnd()}")
            onLog(chunk)
        }
        Log.d(TAG, "chroot command exit code: $output")
        return output
    }

    private fun shellQuote(input: String): String {
        // Use a single-quoted string that handles embedded single quotes safely
        return "'" + input.replace("'", "'\"'\"'") + "'"
    }

    private fun isPackageInstalled(pkg: String): Boolean {
        // -f='${Status}' returns something like 'install ok installed' if successfully installed
        return execChroot("dpkg-query -W -f='\${Status}' $pkg 2>/dev/null | grep -q 'install ok installed'") == 0
    }

    // ── Rooted Chroot App Store & Storage Parity ──

    fun beginPackageOperation() {
        packageOperationCancelled = false
    }

    fun cancelPackageOperation(): Boolean {
        packageOperationCancelled = true
        interruptCommand()
        return true
    }

    fun searchPackages(query: String, limit: Int = 60): List<Map<String, Any>> {
        if (!hasRoot() || !isRootfsReady()) return emptyList()
        ensureMounts()
        val cleanQuery = query.trim().take(60)
        if (!cleanQuery.matches(Regex("[A-Za-z0-9+._ -]*"))) return emptyList()
        val output = executeCommand("apt-cache search --names-only ${shellQuote(cleanQuery.ifEmpty { "." })}")
        val installed = installedPackageRecords().associateBy { it["name"] as String }
        return output.lineSequence().mapNotNull { line ->
            val separator = line.indexOf(" - ")
            if (separator <= 0) return@mapNotNull null
            val name = line.substring(0, separator).substringBefore(':').trim()
            if (!isSafePackageName(name)) return@mapNotNull null
            val description = line.substring(separator + 3).trim()
            val record = installed[name]
            mapOf(
                "name" to name,
                "description" to description,
                "version" to (record?.get("version") ?: ""),
                "section" to (record?.get("section") ?: categoryForPackage(name, description)),
                "installed" to (record != null),
                "gui" to providesDesktopEntry(name),
            )
        }.distinctBy { it["name"] }.take(limit.coerceIn(1, 100)).toList()
    }

    fun getInstalledPackages(limit: Int = 500): List<Map<String, Any>> {
        if (!hasRoot() || !isRootfsReady()) return emptyList()
        val visible = storeInstalledPackages() + setOf(
            "firefox", "code", "code-oss", "libreoffice", "gimp", "blender", "vlc",
            "nodejs", "python3", "imagemagick",
        )
        return installedPackageRecords()
            .filter { record ->
                val name = record["name"] as? String ?: return@filter false
                visible.contains(name)
            }
            .take(limit.coerceIn(1, 1000))
    }

    fun installStorePackage(
        packageName: String,
        onProgress: (Double, String) -> Unit,
        onLog: (String) -> Unit = {},
    ): Boolean {
        if (!hasRoot() || !isRootfsReady()) {
            onProgress(-1.0, "Chroot runtime is not ready")
            return false
        }
        if (!isSafePackageName(packageName)) {
            onProgress(-1.0, "Invalid package name")
            return false
        }
        ensureMounts()
        onProgress(0.08, "Repairing interrupted package operations...")
        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
        if (packageOperationCancelled) {
            onProgress(-1.0, "Installation cancelled")
            return false
        }

        val optionalId = when (packageName) {
            "firefox" -> "firefox"
            "code", "code-oss" -> "code_oss"
            "nodejs" -> "nodejs"
            "imagemagick" -> "imagemagick"
            else -> null
        }

        val ok = if (optionalId != null) {
            installOptionalApp(optionalId, { progress, status ->
                onProgress(if (progress < 0) progress else 0.15 + progress.coerceIn(0.0, 1.0) * 0.78, status)
            }, onLog)
        } else {
            onProgress(0.25, "Installing $packageName...")
            val exitCode = execChroot(
                "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get update && " +
                    "DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y --no-install-recommends $packageName",
                onLog,
            )
            exitCode == 0
        }

        if (packageOperationCancelled) {
            onProgress(-1.0, "Installation cancelled")
            return false
        }

        val checkName = if (packageName == "code-oss" && isPackageInstalled("code")) "code" else packageName
        val installed = ok && isPackageInstalled(checkName)
        if (installed) {
            setStorePackageInstalled(packageName, true)
            execChroot("update-desktop-database /usr/share/applications >/dev/null 2>&1 || true")
        }
        onProgress(if (installed) 1.0 else -1.0, if (installed) "$packageName installed" else "$packageName installation failed")
        return installed
    }

    fun removeStorePackage(
        packageName: String,
        onProgress: (Double, String) -> Unit,
        onLog: (String) -> Unit = {},
    ): Boolean {
        if (!hasRoot() || !isRootfsReady()) {
            onProgress(-1.0, "Chroot runtime is not ready")
            return false
        }
        if (!isSafePackageName(packageName) || isProtectedPackage(packageName)) {
            onProgress(-1.0, "This package is required by ShellSpace")
            return false
        }
        ensureMounts()
        onProgress(0.2, "Removing $packageName...")
        val exitCode = execChroot("DEBIAN_FRONTEND=noninteractive apt-get remove -y $packageName", onLog)
        if (packageOperationCancelled) {
            onProgress(-1.0, "Removal cancelled")
            return false
        }
        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
        val removed = !isPackageInstalled(packageName)
        if (removed) {
            setStorePackageInstalled(packageName, false)
            execChroot("update-desktop-database /usr/share/applications >/dev/null 2>&1 || true")
        }
        onProgress(if (removed) 1.0 else -1.0, if (removed) "$packageName removed" else "$packageName removal failed")
        return removed && exitCode == 0
    }

    fun getUpgradablePackages(refresh: Boolean): List<Map<String, Any>> {
        if (!hasRoot() || !isRootfsReady()) return emptyList()
        ensureMounts()
        if (refresh) {
            execChroot("timeout 120 DEBIAN_FRONTEND=noninteractive apt-get update >/dev/null 2>&1 || true")
        }
        val installed = installedPackageRecords().associateBy { it["name"] as String }
        val output = executeCommand("apt list --upgradable 2>/dev/null")
        return output.lineSequence().mapNotNull { line ->
            if (!line.contains("[upgradable from:")) return@mapNotNull null
            val name = line.substringBefore('/').trim()
            if (!isSafePackageName(name) || isProtectedPackage(name)) return@mapNotNull null
            val newVersion = line.substringAfter('/').split(' ').getOrNull(1).orEmpty()
            val current = line.substringAfter("upgradable from: ").substringBefore(']').trim()
            val record = installed[name]
            val description = record?.get("description") as? String ?: ""
            mapOf(
                "name" to name,
                "version" to newVersion,
                "currentVersion" to current,
                "description" to description,
                "section" to (record?.get("section") ?: categoryForPackage(name, description)),
                "installed" to true,
                "gui" to providesDesktopEntry(name),
            )
        }.distinctBy { it["name"] }.toList()
    }

    fun upgradeAllPackages(
        onProgress: (Double, String) -> Unit,
        onLog: (String) -> Unit = {},
    ): Boolean {
        if (!hasRoot() || !isRootfsReady()) {
            onProgress(-1.0, "Chroot runtime is not ready")
            return false
        }
        ensureMounts()
        onProgress(0.06, "Repairing interrupted package operations...")
        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
        if (packageOperationCancelled) {
            onProgress(-1.0, "Update cancelled")
            return false
        }
        onProgress(0.14, "Checking for updates...")
        val packages = getUpgradablePackages(refresh = true).map { it["name"] as String }
        if (packageOperationCancelled) {
            onProgress(-1.0, "Update cancelled")
            return false
        }
        if (packages.isEmpty()) {
            onProgress(1.0, "Everything is up to date")
            return true
        }
        onProgress(0.3, "Updating ${packages.size} package${if (packages.size == 1) "" else "s"}...")
        val exitCode = execChroot(
            "DEBIAN_FRONTEND=noninteractive apt-get " +
                "-o Dpkg::Options::=--force-confdef " +
                "-o Dpkg::Options::=--force-confold " +
                "install --only-upgrade -y ${packages.joinToString(" ")}",
            onLog,
        )
        if (packageOperationCancelled) {
            onProgress(-1.0, "Update cancelled")
            return false
        }
        onProgress(0.88, "Finishing up...")
        execChroot("DEBIAN_FRONTEND=noninteractive dpkg --configure -a", onLog)
        val remaining = getUpgradablePackages(refresh = false).size
        val ok = exitCode == 0 && remaining < packages.size
        onProgress(
            if (ok) 1.0 else -1.0,
            if (!ok) "Update failed" else if (remaining == 0) "All packages updated" else "$remaining package(s) could not be updated",
        )
        return ok
    }

    fun getStorageInfo(): Map<String, Any> {
        val stat = android.os.StatFs(baseDir.absolutePath)
        val info = mutableMapOf<String, Any>(
            "deviceFree" to stat.availableBytes,
            "deviceTotal" to stat.totalBytes,
            "available" to isRootfsReady(),
        )
        if (!isRootfsReady()) return info
        val rootPath = rootfsDir.absolutePath
        val output = rootShell.exec(
            "cd ${shellQuote(rootPath)} && for d in usr root var/cache/apt var/lib/apt/lists; " +
                "do du -sk \"\$d\" 2>/dev/null; done; true",
        )
        val sizes = output.lineSequence().mapNotNull { line ->
            val parts = line.trim().split(Regex("\\s+"), limit = 2)
            val kb = parts.getOrNull(0)?.toLongOrNull() ?: return@mapNotNull null
            parts.getOrNull(1)?.let { it to kb * 1024 }
        }.toMap()
        val cache = (sizes["var/cache/apt"] ?: 0L) + (sizes["var/lib/apt/lists"] ?: 0L)
        info["system"] = sizes["usr"] ?: 0L
        info["home"] = sizes["root"] ?: 0L
        info["cache"] = cache
        info["packages"] = installedPackageRecords().size
        return info
    }

    fun cleanPackageCache(): Long {
        if (!hasRoot() || !isRootfsReady()) return -1L
        val before = (getStorageInfo()["cache"] as? Long) ?: 0L
        val code = execChroot("apt-get clean")
        if (code != 0) return -1L
        val after = (getStorageInfo()["cache"] as? Long) ?: 0L
        return (before - after).coerceAtLeast(0L)
    }

    private fun installedPackageRecords(): List<Map<String, Any>> {
        if (!hasRoot() || !isRootfsReady()) return emptyList()
        val output = executeCommand(
            "dpkg-query -W -f='\${Package}\\t\${Version}\\t\${Section}\\t\${db:Status-Abbrev}\\t\${binary:Summary}\\n' 2>/dev/null",
        )
        return output.lineSequence().mapNotNull { line ->
            val cols = line.split('\t')
            if (cols.size < 4 || !cols[3].startsWith("ii")) return@mapNotNull null
            val name = cols[0].substringBefore(':').trim()
            if (!isSafePackageName(name)) return@mapNotNull null
            val version = cols[1].trim()
            val section = cols[2].trim()
            val description = cols.getOrNull(4)?.trim().orEmpty()
            mapOf(
                "name" to name,
                "description" to description,
                "version" to version,
                "section" to section.ifEmpty { categoryForPackage(name, description) },
                "installed" to true,
                "gui" to providesDesktopEntry(name),
                "removable" to !isProtectedPackage(name),
            )
        }.sortedBy { (it["name"] as String).lowercase() }.toList()
    }

    private fun providesDesktopEntry(packageName: String): Boolean {
        val fileList = File(rootfsDir, "var/lib/dpkg/info/$packageName.list")
        return fileList.isFile && runCatching {
            fileList.useLines { lines ->
                lines.any { it.contains("/share/applications/") && it.endsWith(".desktop") }
            }
        }.getOrDefault(false)
    }

    private fun categoryForPackage(name: String, description: String): String {
        val text = "$name $description".lowercase()
        return when {
            listOf("browser", "firefox", "chromium").any(text::contains) -> "Internet"
            listOf("editor", "compiler", "git", "python", "nodejs", "ide").any(text::contains) -> "Development"
            listOf("image", "photo", "graphics", "gimp", "blender").any(text::contains) -> "Graphics"
            listOf("audio", "video", "media", "music", "vlc").any(text::contains) -> "Multimedia"
            listOf("office", "document", "spreadsheet", "pdf").any(text::contains) -> "Office"
            else -> "System"
        }
    }

    private fun isSafePackageName(packageName: String): Boolean =
        packageName.matches(Regex("[a-z0-9][a-z0-9+.-]{0,127}"))

    private fun isProtectedPackage(packageName: String): Boolean =
        packageName in setOf(
            "apt", "bash", "coreutils", "dpkg", "dbus-x11", "xclip", "pulseaudio",
            "python3", "xfce4", "xfce4-session", "xfce4-panel", "xfdesktop", "xfwm4",
            "xfconf", "thunar", "lxqt", "mate-desktop-environment",
        )

    private fun storeInstalledPackages(): Set<String> =
        context.getSharedPreferences("chroot_package_store", Context.MODE_PRIVATE)
            .getStringSet("installed", emptySet())
            ?.toSet()
            .orEmpty()

    private fun setStorePackageInstalled(packageName: String, installed: Boolean) {
        val preferences = context.getSharedPreferences("chroot_package_store", Context.MODE_PRIVATE)
        val packages = preferences.getStringSet("installed", emptySet())?.toMutableSet() ?: mutableSetOf()
        if (installed) packages.add(packageName) else packages.remove(packageName)
        preferences.edit().putStringSet("installed", packages).commit()
    }
}
