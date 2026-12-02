import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-[#0B0F17] mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
        <p className="font-medium text-slate-300">
          PrepDeck · JSON MCQ Practice & Progress Platform
        </p>
        <p>Made by Mohiraj Das · Only for beta testing for now</p>
      </div>
    </footer>
  );
};
