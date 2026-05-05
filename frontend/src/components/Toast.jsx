import React from 'react';
import { motion } from 'framer-motion';

const TYPE_STYLES = {
  info: 'bg-gray-800 border-gray-600 text-gray-100',
  success: 'bg-green-900 border-green-600 text-green-100',
  warning: 'bg-yellow-900 border-yellow-600 text-yellow-100',
  error: 'bg-red-900 border-red-600 text-red-100',
};

const TYPE_ICONS = {
  info: 'ℹ️',
  success: '✅',
  warning: '⚠️',
  error: '❌',
};

export default function Toast({ message, type = 'info' }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 60 }}
      className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium shadow-lg max-w-xs ${TYPE_STYLES[type]}`}
    >
      <span>{TYPE_ICONS[type]}</span>
      <span>{message}</span>
    </motion.div>
  );
}
