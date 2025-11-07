import React from 'react';
import { InstagramIcon, TwitterIcon, FacebookIcon, SnapchatIcon, TikTokIcon } from './icons';
import { useUser } from '../context/UserContext';
import { SocialMediaLinks } from '../types';

interface FooterProps {
  onAdminClick: () => void;
}

const socialPlatforms: { key: keyof SocialMediaLinks; icon: React.FC<{ className?: string }>; hoverClasses: string; ariaLabel: string }[] = [
    { key: 'instagram', icon: InstagramIcon, hoverClasses: 'hover:bg-pink-500/20 hover:text-pink-400', ariaLabel: 'Instagram' },
    { key: 'snapchat', icon: SnapchatIcon, hoverClasses: 'hover:bg-yellow-500/20 hover:text-yellow-400', ariaLabel: 'Snapchat' },
    { key: 'twitter', icon: TwitterIcon, hoverClasses: 'hover:bg-sky-500/20 hover:text-sky-400', ariaLabel: 'Twitter' },
    { key: 'facebook', icon: FacebookIcon, hoverClasses: 'hover:bg-blue-500/20 hover:text-blue-500', ariaLabel: 'Facebook' },
    { key: 'tiktok', icon: TikTokIcon, hoverClasses: 'hover:bg-cyan-400/20 hover:text-cyan-400', ariaLabel: 'TikTok' },
];


const Footer: React.FC<FooterProps> = ({ onAdminClick }) => {
  const { drhopeData } = useUser();
  const { socialMediaLinks } = drhopeData;

  return (
    <footer className="bg-theme-gradient backdrop-blur-lg pt-8 pb-6 mt-16 border-t border-violet-500/20 shadow-2xl">
      <div className="container mx-auto px-4 text-center">
        <div className="flex justify-center space-x-4 sm:space-x-6 mb-6">
          {socialPlatforms.map(platform => {
              const link = socialMediaLinks?.[platform.key];
              if (link) {
              const Icon = platform.icon;
              return (
                  <a 
                  key={platform.key}
                  href={link} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  aria-label={platform.ariaLabel}
                  className={`group w-12 h-12 rounded-full flex items-center justify-center bg-white/5 text-gray-400 transition-all duration-300 ${platform.hoverClasses}`}
                  >
                  <Icon className="w-6 h-6 transition-transform duration-300 group-hover:scale-125" />
                  </a>
              );
              }
              return null;
          })}
        </div>
        <p className="text-slate-400 text-sm">جميع الحقوق محفوظة لـ Nawaya Event &copy; {new Date().getFullYear()}</p>
        <div className="mt-4">
          <button onClick={onAdminClick} className="text-xs text-slate-500 hover:text-fuchsia-400 transition-colors">
            Admin Panel
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;