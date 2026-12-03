import React from 'react';

export const SplashScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 bg-navy-gradient flex flex-col items-center justify-center px-6 text-center text-white">
      <div className="w-32 h-32 rounded-full bg-white p-1.5 shadow-2xl mb-5 animate-pulse">
        <img
          src="/assets/logo.jpg"
          alt="Mapindo Auto Repair Logo"
          className="w-full h-full object-cover rounded-full"
        />
      </div>
      <h1 className="text-3xl font-extrabold tracking-wide uppercase">
        Mapindo Auto Repair
      </h1>
      <p className="text-xs font-semibold tracking-widest uppercase text-secondary-light mt-1">
        Professional Finishing &amp; Bodywork
      </p>
      <p className="text-sm text-white/80 italic mt-4">
        &ldquo;Mapindo – Your Car, Our Priority&rdquo;
      </p>
      <div className="mt-8 w-36 h-1 bg-white/20 rounded-full overflow-hidden">
        <div className="h-full w-1/2 bg-accent rounded-full animate-[pulse_1s_ease-in-out_infinite]" />
      </div>
    </div>
  );
};
