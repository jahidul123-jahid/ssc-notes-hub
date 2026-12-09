import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

const toBnDigits = (s: string) => s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

export const ExamCountdownBanner: React.FC = () => {
  const { isBn } = useLanguage();
  // SSC 2027 board examination start
  const targetDate = new Date('2027-05-30T00:00:00+06:00').getTime();

  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const updateCountdown = () => {
      const difference = Math.max(0, targetDate - Date.now());
      setTimeLeft({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      });
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  const fmt = (n: number, pad = true) => {
    const s = pad ? String(n).padStart(2, '0') : String(n);
    return isBn ? toBnDigits(s) : s;
  };

  const units = [
    { value: fmt(timeLeft.days, false), label: isBn ? 'দিন' : 'Days', lead: true },
    { value: fmt(timeLeft.hours), label: isBn ? 'ঘণ্টা' : 'Hours' },
    { value: fmt(timeLeft.minutes), label: isBn ? 'মিনিট' : 'Minutes' },
    { value: fmt(timeLeft.seconds), label: isBn ? 'সেকেন্ড' : 'Seconds' },
  ];

  return (
    <div
      id="exam-countdown"
      className="relative bg-white rounded-2xl border border-cardBorder pl-7 sm:pl-10 pr-5 sm:pr-8 py-6 sm:py-7"
    >
      <span className="absolute left-4 sm:left-5 top-5 bottom-5 w-0.5 bg-margin rounded-full" aria-hidden="true" />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-lg">
          <p className="text-sm text-secondaryText mb-1">
            {isBn ? 'SSC ২০২৭ · পরীক্ষা শুরু ৩০ মে' : 'SSC 2027 · exams start 30 May'}
          </p>
          <h3 className="text-xl sm:text-2xl font-semibold text-primaryText">
            {isBn ? 'পরীক্ষার আর বাকি' : 'Time left until the exam'}
          </h3>
          <p className="mt-1 text-sm text-secondaryText leading-relaxed">
            {isBn
              ? 'নিয়মিত রিভিশন আর অধ্যায়ভিত্তিক মডেল টেস্টে প্রস্তুতি এগিয়ে রাখো'
              : 'Keep revising and take chapter-wise model tests'}
          </p>
        </div>

        <div className="grid grid-cols-4 divide-x divide-cardBorder rounded-xl border border-cardBorder bg-paperBg shrink-0">
          {units.map((u) => (
            <div key={u.label} className="px-3 sm:px-5 py-3 text-center min-w-[64px] sm:min-w-[84px]">
              <span className={`block text-2xl sm:text-3xl font-semibold tabular-nums leading-none ${u.lead ? 'text-brand-600' : 'text-primaryText'}`}>
                {u.value}
              </span>
              <span className="block mt-2 text-xs text-secondaryText">{u.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
