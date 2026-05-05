import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const DICE_FACES = {
  1: '⚀',
  2: '⚁',
  3: '⚂',
  4: '⚃',
  5: '⚄',
  6: '⚅',
};

export default function Dice({ value, isRolling }) {
  const [displayValue, setDisplayValue] = useState(value || 1);

  useEffect(() => {
    if (isRolling) {
      // Animate through random faces while rolling
      let count = 0;
      const interval = setInterval(() => {
        setDisplayValue(Math.floor(Math.random() * 6) + 1);
        count++;
        if (count > 8) clearInterval(interval);
      }, 80);
      return () => clearInterval(interval);
    } else if (value) {
      setDisplayValue(value);
    }
  }, [isRolling, value]);

  return (
    <motion.div
      animate={isRolling ? { rotate: [0, 15, -15, 10, -10, 0], scale: [1, 1.1, 1] } : {}}
      transition={{ duration: 0.6 }}
      className="text-6xl sm:text-7xl select-none"
      aria-label={`Dice showing ${displayValue}`}
    >
      {DICE_FACES[displayValue]}
    </motion.div>
  );
}
