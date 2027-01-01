import { ArrowLeft } from 'lucide-react';

interface NotFoundPageProps {
  navigate: (path: string) => void;
}

export function NotFoundPage({ navigate }: NotFoundPageProps) {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-28 sm:py-36 text-center space-y-6 animate-fade-in">
      <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] tabular-nums">
        404 · Page Not Found
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
        This page could not be found.
      </h1>
      <p className="text-base text-[#615D56] dark:text-[#A6A096] max-w-md mx-auto">
        The link may have moved or been typed incorrectly. You can return home or explore the archive.
      </p>
      <div className="pt-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Return Home
        </button>
      </div>
    </div>
  );
}
