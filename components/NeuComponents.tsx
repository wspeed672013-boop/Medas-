import React from 'react';

interface NeuProps {
  children?: React.ReactNode;
  className?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  style?: React.CSSProperties;
}

export const NeuCard: React.FC<NeuProps> = ({ children, className = "", onClick, onMouseEnter, style }) => {
  return (
    <div 
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      style={style}
      className={`
        bg-[#e0e0e0] dark:bg-[#212121]
        rounded-3xl 
        shadow-[9px_9px_16px_rgb(163,177,198,0.6),-9px_-9px_16px_rgba(255,255,255,0.8)] 
        dark:shadow-[9px_9px_16px_#151515,-9px_-9px_16px_#2d2d2d]
        p-5 
        transition-all 
        duration-300 
        ease-in-out
        text-neu-text dark:text-neu-dark-text
        ${onClick ? 'cursor-pointer hover:transform hover:-translate-y-1 active:shadow-[inset_6px_6px_10px_rgb(163,177,198,0.6),inset_-6px_-6px_10px_rgba(255,255,255,0.8)] dark:active:shadow-[inset_6px_6px_10px_#151515,inset_-6px_-6px_10px_#2d2d2d]' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

export const NeuButton: React.FC<NeuProps> = ({ children, className = "", onClick, style }) => {
  return (
    <button 
      onClick={onClick}
      style={style}
      className={`
        bg-[#e0e0e0] dark:bg-[#212121]
        rounded-full 
        shadow-[6px_6px_10px_rgb(163,177,198,0.6),-6px_-6px_10px_rgba(255,255,255,0.8)] 
        dark:shadow-[6px_6px_10px_#151515,-6px_-6px_10px_#2d2d2d]
        px-6 py-2.5
        font-semibold 
        tracking-wide 
        text-neu-text dark:text-neu-dark-text
        active:shadow-[inset_4px_4px_8px_rgb(163,177,198,0.6),inset_-4px_-4px_8px_rgba(255,255,255,0.8)]
        dark:active:shadow-[inset_4px_4px_8px_#151515,inset_-4px_-4px_8px_#2d2d2d]
        transition-all 
        duration-200
        hover:text-gray-900 dark:hover:text-white
        focus:outline-none
        ${className}
      `}
    >
      {children}
    </button>
  );
};

interface NeuInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
  style?: React.CSSProperties;
}

export const NeuInput: React.FC<NeuInputProps> = ({ className = "", style, ...props }) => {
  return (
    <input 
      style={style}
      className={`
        w-full
        bg-[#e0e0e0] dark:bg-[#212121]
        rounded-full 
        shadow-[inset_5px_5px_10px_rgb(163,177,198,0.6),inset_-5px_-5px_10px_rgba(255,255,255,0.8)] 
        dark:shadow-[inset_5px_5px_10px_#151515,inset_-5px_-5px_10px_#2d2d2d]
        px-5 py-3
        text-neu-text dark:text-gray-200
        placeholder-gray-500 dark:placeholder-gray-600
        outline-none
        focus:ring-0
        transition-all
        duration-300
        ${className}
      `}
      {...props}
    />
  );
};

export const NeuBadge: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span className="
    inline-block 
    px-4 py-1 
    mb-2 mr-2
    text-sm 
    font-medium 
    text-neu-text dark:text-gray-300
    rounded-full 
    bg-[#e0e0e0] dark:bg-[#212121]
    shadow-[3px_3px_6px_rgb(163,177,198,0.6),-3px_-3px_6px_rgba(255,255,255,0.8)]
    dark:shadow-[3px_3px_6px_#151515,-3px_-3px_6px_#2d2d2d]
  ">
    {children}
  </span>
);

export const NeuModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/10 dark:bg-black/40 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#e0e0e0] dark:bg-[#212121] rounded-3xl shadow-[20px_20px_40px_rgb(163,177,198,0.6),-20px_-20px_40px_rgba(255,255,255,0.8)] dark:shadow-[20px_20px_40px_#000000,-20px_-20px_40px_#2d2d2d] p-8 animate-scale-in">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
        <h2 className="text-2xl font-bold mb-6 text-gray-700 dark:text-gray-200">{title}</h2>
        {children}
      </div>
    </div>
  );
};

export const NeuChatBubble: React.FC<{
  role: 'user' | 'model';
  children: React.ReactNode;
}> = ({ role, children }) => {
  const isUser = role === 'user';
  return (
    <div className={`flex w-full mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div 
        className={`
          max-w-[80%] 
          p-4 
          rounded-2xl 
          text-sm 
          leading-relaxed
          ${isUser 
            ? 'bg-[#e0e0e0] dark:bg-[#212121] shadow-[inset_3px_3px_6px_#bebebe,inset_-3px_-3px_6px_#ffffff] dark:shadow-[inset_3px_3px_6px_#151515,inset_-3px_-3px_6px_#2d2d2d] text-gray-700 dark:text-gray-300 rounded-tr-none' 
            : 'bg-[#e0e0e0] dark:bg-[#212121] shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff] dark:shadow-[5px_5px_10px_#151515,-5px_-5px_10px_#2d2d2d] text-gray-600 dark:text-gray-400 rounded-tl-none'
          }
        `}
      >
        {children}
      </div>
    </div>
  );
};