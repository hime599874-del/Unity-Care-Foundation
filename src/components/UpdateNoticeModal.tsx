
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface UpdateNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const UpdateNoticeModal: React.FC<UpdateNoticeModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-[10000] p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-[340px] bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100"
          >
            <div className="p-10 flex flex-col items-center text-center">
              <div className="w-16 h-16 mb-8 flex items-center justify-center">
                <img 
                  src="https://img.icons8.com/color/96/google-logo.png" 
                  alt="Google" 
                  className="w-full h-full object-contain"
                />
              </div>
              
              <h3 className="text-2xl font-black text-slate-900 mb-6 font-['Baloo_Da_2'] tracking-tight">
                Important Update
              </h3>
              
              <div className="space-y-2 mb-12 px-2">
                <p className="text-xl font-bold text-slate-800 leading-tight font-sans">
                  System will be expire Soon.
                </p>
                <p className="text-xl font-bold text-slate-800 leading-tight font-sans">
                  Please upgrade new version
                </p>
              </div>
              
              <button
                onClick={onClose}
                className="w-full py-4 bg-[#009688] text-white rounded-2xl font-black uppercase text-xs tracking-widest active:scale-95 transition-all shadow-lg shadow-teal-100"
              >
                DISMISS
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default UpdateNoticeModal;
