import React, { useEffect, useRef, useState } from 'react';
import { Copy, CornerDownLeft, Trash2, X } from 'lucide-react';
import { useAppState } from '../context/AppContext';

const EXTRA_KEYS = ['ESC', 'TAB', 'CTRL', '↑', '↓', 'HOME', 'END', '/', '-', '|', 'neofetch', 'virsh list'];

export const TerminalSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    terminalLines,
    isProotTerminal,
    activeVmConsoleId,
    vms,
    executeCommand,
    clearTerminal,
    interruptCommand,
    showToast,
  } = useAppState();

  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [ctrlArmed, setCtrlArmed] = useState(false);

  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeVm = activeVmConsoleId ? vms.find((v) => v.id === activeVmConsoleId) : null;

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight, behavior: 'smooth' });
  }, [terminalLines]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = (overrideCmd?: string) => {
    const cmd = (overrideCmd ?? input).trim();
    if (!cmd) return;
    setHistory((prev) => (prev[prev.length - 1] === cmd ? prev : [...prev, cmd]));
    setHistoryIdx(-1);
    setInput('');
    executeCommand(cmd);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(terminalLines.join('\n'));
      showToast('Terminal output copied', 'success');
    } catch {
      showToast('Copy not available in this context', 'warning');
    }
  };

  const stepHistory = (dir: number) => {
    if (history.length === 0) return;
    if (historyIdx === -1) {
      if (dir > 0) return;
      const next = history.length - 1;
      setHistoryIdx(next);
      setInput(history[next]);
    } else {
      const next = historyIdx + dir;
      if (next >= history.length) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const clamped = Math.max(0, next);
        setHistoryIdx(clamped);
        setInput(history[clamped]);
      }
    }
  };

  const onExtraKey = (key: string) => {
    inputRef.current?.focus();
    if (key === 'neofetch' || key === 'virsh list') {
      submit(key);
      return;
    }
    switch (key) {
      case 'ESC':
        setInput('');
        break;
      case 'TAB': {
        const match = [...history].reverse().find((h) => h.startsWith(input) && h !== input);
        if (match) setInput(match);
        break;
      }
      case 'CTRL':
        setCtrlArmed((v) => !v);
        break;
      case '↑':
        stepHistory(-1);
        break;
      case '↓':
        stepHistory(1);
        break;
      case 'HOME':
        inputRef.current?.setSelectionRange(0, 0);
        break;
      case 'END':
        inputRef.current?.setSelectionRange(input.length, input.length);
        break;
      default:
        setInput((prev) => prev + key);
    }
  };

  const handleInputChange = (val: string) => {
    if (ctrlArmed && val.length > input.length) {
      const letter = val[val.length - 1].toLowerCase();
      setCtrlArmed(false);
      if (letter === 'c') interruptCommand();
      else if (letter === 'l') clearTerminal();
      else if (letter === 'u') setInput('');
      return;
    }
    setInput(val);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 sm:items-center sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[80vh] w-full max-w-[780px] flex-col overflow-hidden rounded-t-[24px] sm:rounded-[20px] border border-[#213457] bg-[#060B16] text-[#E6EDF7] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1A2A47] bg-[#0B1325] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-ss text-[13px] font-semibold text-[#F1F5FB]">
              {activeVm
                ? `Serial Console · ${activeVm.name} (${activeVm.arch})`
                : isProotTerminal
                ? 'Debian 12.9 PRoot Shell'
                : 'ShellSpace Terminal · Linux'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy output"
              className="rounded-lg p-1.5 text-[#88A0C6] hover:bg-[#16233D] hover:text-white cursor-pointer"
            >
              <Copy size={16} />
            </button>
            <button
              type="button"
              onClick={clearTerminal}
              title="Clear terminal"
              className="rounded-lg p-1.5 text-[#88A0C6] hover:bg-[#16233D] hover:text-white cursor-pointer"
            >
              <Trash2 size={16} />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close"
              className="rounded-lg p-1.5 text-[#88A0C6] hover:bg-[#16233D] hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Output */}
        <div
          ref={outputRef}
          className="font-mono-ss flex-1 overflow-y-auto px-4 py-3.5 text-[13px] leading-[1.5] whitespace-pre-wrap"
        >
          {terminalLines.map((line, idx) => (
            <div
              key={idx}
              className={
                line.startsWith('$ ') || line.startsWith('root@')
                  ? 'text-[#4ADE80]'
                  : 'text-[#DCE6F5]'
              }
            >
              {line || '\u00A0'}
            </div>
          ))}
        </div>

        {/* Extra Keys Bar */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-[#1A2A47] bg-[#0A1120] px-3 py-2">
          {EXTRA_KEYS.map((k) => {
            const active = k === 'CTRL' && ctrlArmed;
            return (
              <button
                key={k}
                type="button"
                onClick={() => onExtraKey(k)}
                className={`font-mono-ss shrink-0 rounded-[8px] px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#3B82F6] text-white'
                    : 'bg-[#16233D] text-[#C8D6EC] hover:bg-[#1E3154]'
                }`}
              >
                {k}
              </button>
            );
          })}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-2.5 border-t border-[#1A2A47] bg-[#0D172B] px-4 py-2.5"
        >
          <span className="font-mono-ss text-[14px] font-bold text-[#4ADE80]">
            {activeVm || isProotTerminal ? '#' : '$'}
          </span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                stepHistory(-1);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                stepHistory(1);
              } else if (e.key === 'c' && e.ctrlKey) {
                e.preventDefault();
                interruptCommand();
              } else if (e.key === 'l' && e.ctrlKey) {
                e.preventDefault();
                clearTerminal();
              }
            }}
            placeholder="Enter Linux or VM command (e.g. apt show qemu-system-aarch64, virsh list)..."
            className="font-mono-ss flex-1 bg-transparent text-[13px] text-[#F1F5FB] outline-none placeholder:text-[#576F96]"
          />
          <button
            type="submit"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B82F6] text-white hover:opacity-90 cursor-pointer"
          >
            <CornerDownLeft size={15} />
          </button>
        </form>
      </div>
    </div>
  );
};
