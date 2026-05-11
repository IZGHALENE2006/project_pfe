export default function Footer() {
  return (
    <footer className="w-full py-12 px-5 mt-auto bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex flex-col items-center md:items-start gap-2 text-center md:text-left">
          <span className="font-display font-black text-slate-900 text-lg">TrimTime</span>
          <p className="text-xs text-slate-500 font-medium tracking-wide">
            &copy; 2024 TrimTime Hospitality Group. All rights reserved.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-8">
          <a className="text-xs font-semibold text-slate-500 hover:text-primary-brand transition-colors" href="#">Support</a>
          <a className="text-xs font-semibold text-slate-500 hover:text-primary-brand transition-colors" href="#">Terms of Service</a>
          <a className="text-xs font-semibold text-slate-500 hover:text-primary-brand transition-colors" href="#">Privacy Policy</a>
          <a className="text-xs font-semibold text-slate-500 hover:text-primary-brand transition-colors" href="#">Barber Resources</a>
        </div>
      </div>
    </footer>
  );
}
