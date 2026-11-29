import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';

export const ExamCountdownBanner: React.FC = () => {
  // SSC Board Examination Target Date (180 days countdown)
  const targetDate = new Date('2027-05-26T00:00:00+06:00').getTime();

  const [timeLeft, setTimeLeft] = useState({
    days: 180,
    hours: 0,
    minutes: 0,
    seconds: 0
  });

  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const difference = targetDate - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 180, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return (
    <div
      id="exam-countdown"
      className="relative overflow-hidden bg-gradient-to-r from-brand-600 via-indigo-600 to-violetAccent rounded-3xl p-5 sm:p-7 text-white shadow-soft border border-white/20 backdrop-blur-md transition-all"
    >
      {/* Decorative ambient background blur lights */}
      <div className="absolute -top-12 -left-12 w-48 h-48 bg-white/20 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -right-12 w-56 h-56 bg-brand-400/25 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        {/* Left Information */}
        <div className="space-y-1.5 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold border border-white/25 backdrop-blur-md">
            <Calendar className="w-3.5 h-3.5 text-white/90" />
            SSC Board Exam Countdown
          </div>
          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-xs">
            Aiming for GPA-5? Every second counts!
          </h3>
          <p className="text-xs text-white/90 font-medium">
            Regular revision and chapter-wise model tests will take you to the result you want.
          </p>
        </div>

        {/* Right Countdown Blocks with subtle blur matching Explore Subjects button */}
        <div className="grid grid-cols-4 gap-2 w-full md:w-auto md:flex md:items-center md:gap-3 shrink-0">
          {/* Days */}
          <div className="bg-white/15 backdrop-blur-md px-1 md:px-4 py-2.5 rounded-2xl border border-white/25 text-center min-w-0 md:min-w-[70px] shadow-sm hover:bg-white/20 transition-all">
            <div className="text-xl sm:text-2xl font-black text-amber-300 font-mono">
              {timeLeft.days}
            </div>
            <div className="text-[10px] text-white/80 font-semibold uppercase">Days</div>
          </div>

          <span className="hidden md:inline text-lg font-bold text-white/60 select-none">:</span>

          {/* Hours */}
          <div className="bg-white/15 backdrop-blur-md px-1 md:px-4 py-2.5 rounded-2xl border border-white/25 text-center min-w-0 md:min-w-[70px] shadow-sm hover:bg-white/20 transition-all">
            <div className="text-xl sm:text-2xl font-black text-emerald-300 font-mono">
              {String(timeLeft.hours).padStart(2, '0')}
            </div>
            <div className="text-[10px] text-white/80 font-semibold uppercase">Hours</div>
          </div>

          <span className="hidden md:inline text-lg font-bold text-white/60 select-none">:</span>

          {/* Minutes */}
          <div className="bg-white/15 backdrop-blur-md px-1 md:px-4 py-2.5 rounded-2xl border border-white/25 text-center min-w-0 md:min-w-[70px] shadow-sm hover:bg-white/20 transition-all">
            <div className="text-xl sm:text-2xl font-black text-cyan-200 font-mono">
              {String(timeLeft.minutes).padStart(2, '0')}
            </div>
            <div className="text-[10px] text-white/80 font-semibold uppercase">Minutes</div>
          </div>

          <span className="hidden md:inline text-lg font-bold text-white/60 select-none">:</span>

          {/* Seconds */}
          <div className="bg-white/15 backdrop-blur-md px-1 md:px-4 py-2.5 rounded-2xl border border-white/25 text-center min-w-0 md:min-w-[70px] shadow-sm hover:bg-white/20 transition-all">
            <div className="text-xl sm:text-2xl font-black text-rose-200 font-mono">
              {String(timeLeft.seconds).padStart(2, '0')}
            </div>
            <div className="text-[10px] text-white/80 font-semibold uppercase">Seconds</div>
          </div>
        </div>

      </div>
    </div>
  );
};
