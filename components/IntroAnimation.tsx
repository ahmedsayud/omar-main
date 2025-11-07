import React from 'react';
import { useUser } from '../context/UserContext';

const Bird: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 100 70" className={`bird ${className}`} fill="currentColor">
    <path className="bird-wing" d="M 50,70 C 40,60 10,40 0,20 C 15,25 30,30 50,30 C 70,30 85,25 100,20 C 90,40 60,60 50,70 Z" />
  </svg>
);

const IntroAnimation: React.FC = () => {
  const { drhopeData } = useUser();
  const introText = drhopeData.introText || 'يُحِبُّهُمْ وَيُحِبُّونَهُۥٓ';

  return (
    <div className="fixed inset-0 bg-theme-gradient flex flex-col justify-center items-center z-50 overflow-hidden">
      <div className="absolute inset-0 z-0">
        <Bird className="bird-1" />
        <Bird className="bird-2" />
        <Bird className="bird-3" />
        <Bird className="bird-4" />
        <Bird className="bird-5" />
        <Bird className="bird-6" />
        <Bird className="bird-7" />
        <Bird className="bird-8" />
      </div>
      <div className="relative z-10 flex flex-col items-center">
        <h1 className="nawaya-intro-text text-4xl sm:text-5xl font-bold">
            {introText}
        </h1>
      </div>
    </div>
  );
};

export default IntroAnimation;