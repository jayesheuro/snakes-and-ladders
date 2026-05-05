import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function MoveLog({ moves }) {
  const [open, setOpen] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [moves, open]);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      {/* Header — always visible, click to toggle */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-gray-800 transition-colors"
      >
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Move Log {moves.length > 0 && <span className="text-gray-500 normal-case font-normal">({moves.length})</span>}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-gray-500 text-xs"
        >
          ▼
        </motion.span>
      </button>

      {/* Collapsible body */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="log-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto scrollbar-hide px-3 pb-3">
              {moves.length === 0 && (
                <p className="text-xs text-gray-600 text-center py-2">No moves yet</p>
              )}
              {moves.map((move, idx) => (
                <div key={idx} className="text-xs text-gray-400 bg-gray-800 rounded-lg px-3 py-1.5">
                  <span style={{ color: move.color }} className="font-semibold">{move.playerName}</span>
                  {' '}rolled <span className="text-white font-bold">{move.diceValue}</span>
                  {' → '}<span className="text-white">{move.finalPosition}</span>
                  {move.event?.type === 'snake' && <span className="text-red-400"> 🐍→{move.event.to}</span>}
                  {move.event?.type === 'ladder' && <span className="text-emerald-400"> 🪜→{move.event.to}</span>}
                  {move.rawNewPosition > 100 && <span className="text-yellow-500"> (overshot)</span>}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
