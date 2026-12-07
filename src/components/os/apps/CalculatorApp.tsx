import React, { useEffect, useState } from 'react';

export function CalculatorApp({ isDark, isActive = true }: { isDark: boolean; isActive?: boolean }) {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const [history, setHistory] = useState('');

  const inputDigit = (d: string) => {
    if (fresh) {
      setDisplay(d === '.' ? '0.' : d);
      setFresh(false);
    } else {
      if (d === '.' && display.includes('.')) return;
      setDisplay(display.length >= 13 ? display : display + d);
    }
  };

  const compute = (a: number, b: number, operator: string) => {
    switch (operator) {
      case '+': return a + b;
      case '−': return a - b;
      case '×': return a * b;
      case '÷': return b === 0 ? NaN : a / b;
      default: return b;
    }
  };

  const chooseOp = (nextOp: string) => {
    const val = parseFloat(display);
    if (prev !== null && op && !fresh) {
      const res = compute(prev, val, op);
      const formatted = Number.isNaN(res) ? 'Error' : String(Number(res.toPrecision(10)));
      setDisplay(formatted);
      setPrev(Number.isNaN(res) ? null : res);
      setHistory(`${formatted} ${nextOp}`);
    } else {
      setPrev(val);
      setHistory(`${display} ${nextOp}`);
    }
    setOp(nextOp);
    setFresh(true);
  };

  const evaluate = () => {
    if (prev === null || !op) return;
    const val = parseFloat(display);
    const res = compute(prev, val, op);
    setHistory(`${prev} ${op} ${val} =`);
    setDisplay(Number.isNaN(res) ? 'Error' : String(Number(res.toPrecision(10))));
    setPrev(null);
    setOp(null);
    setFresh(true);
  };

  const clear = () => {
    setDisplay('0');
    setPrev(null);
    setOp(null);
    setFresh(true);
    setHistory('');
  };

  useEffect(() => {
    if (!isActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^[0-9.]$/.test(e.key)) inputDigit(e.key);
      else if (e.key === '+') chooseOp('+');
      else if (e.key === '-') chooseOp('−');
      else if (e.key === '*') chooseOp('×');
      else if (e.key === '/') {
        e.preventDefault();
        chooseOp('÷');
      }
      else if (e.key === 'Enter' || e.key === '=') evaluate();
      else if (e.key === 'Backspace') setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'));
      else if (e.key === 'Escape') clear();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const numBtn = isDark
    ? 'bg-white/[0.13] hover:bg-white/[0.22] text-white'
    : 'bg-white/90 hover:bg-white text-slate-900 shadow-sm';
  const fnBtn = isDark
    ? 'bg-white/[0.24] hover:bg-white/[0.32] text-white'
    : 'bg-slate-300/85 hover:bg-slate-300 text-slate-900';

  const rows: Array<Array<{ label: string; kind: 'fn' | 'op' | 'num'; span?: boolean; onClick: () => void }>> = [
    [
      { label: prev || display !== '0' ? 'C' : 'AC', kind: 'fn', onClick: clear },
      { label: '+/−', kind: 'fn', onClick: () => setDisplay((d) => (d.startsWith('-') ? d.slice(1) : d === '0' ? '0' : '-' + d)) },
      { label: '%', kind: 'fn', onClick: () => setDisplay((d) => String(parseFloat(d) / 100)) },
      { label: '÷', kind: 'op', onClick: () => chooseOp('÷') },
    ],
    [
      { label: '7', kind: 'num', onClick: () => inputDigit('7') },
      { label: '8', kind: 'num', onClick: () => inputDigit('8') },
      { label: '9', kind: 'num', onClick: () => inputDigit('9') },
      { label: '×', kind: 'op', onClick: () => chooseOp('×') },
    ],
    [
      { label: '4', kind: 'num', onClick: () => inputDigit('4') },
      { label: '5', kind: 'num', onClick: () => inputDigit('5') },
      { label: '6', kind: 'num', onClick: () => inputDigit('6') },
      { label: '−', kind: 'op', onClick: () => chooseOp('−') },
    ],
    [
      { label: '1', kind: 'num', onClick: () => inputDigit('1') },
      { label: '2', kind: 'num', onClick: () => inputDigit('2') },
      { label: '3', kind: 'num', onClick: () => inputDigit('3') },
      { label: '+', kind: 'op', onClick: () => chooseOp('+') },
    ],
    [
      { label: '0', kind: 'num', span: true, onClick: () => inputDigit('0') },
      { label: '.', kind: 'num', onClick: () => inputDigit('.') },
      { label: '=', kind: 'op', onClick: evaluate },
    ],
  ];

  return (
    <div className="flex-1 flex flex-col justify-end p-4 gap-3 select-none">
      <div className="text-right px-2 pt-2">
        <div className="text-xs opacity-45 h-4 tabular-nums truncate">{history}</div>
        <div className="text-[44px] font-light leading-none tracking-tight tabular-nums truncate mt-1">
          {display}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {rows.flat().map((btn) => {
          const activeOp = btn.kind === 'op' && op === btn.label && fresh;
          const style =
            btn.kind === 'op'
              ? activeOp
                ? 'bg-white text-[#d98a42]'
                : 'bg-[#e89c54] hover:brightness-110 text-[#0c0e14] font-semibold'
              : btn.kind === 'fn'
              ? fnBtn
              : numBtn;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={btn.onClick}
              className={`h-12 rounded-full text-lg font-medium active:scale-95 transition cursor-pointer ${
                btn.span ? 'col-span-2 text-left pl-6' : ''
              } ${style}`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
