export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-surface-container-high border-t border-outline-variant px-4 py-16 mt-24">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex flex-col items-center md:items-start gap-2">
          <span className="text-2xl font-black text-on-surface">TrimTime</span>
          <p className="text-sm text-on-surface-variant">(c) {currentYear} TrimTime Booking. All rights reserved.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-4">
          <a className="text-on-surface-variant text-sm font-medium hover:text-primary transition-colors" href="#">Browse Barbers</a>
          <a className="text-on-surface-variant text-sm font-medium hover:text-primary transition-colors" href="#">Privacy</a>
          <a className="text-on-surface-variant text-sm font-medium hover:text-primary transition-colors" href="#">Terms</a>
          <a className="text-on-surface-variant text-sm font-medium hover:text-primary transition-colors" href="#">Support</a>
          <a className="text-on-surface-variant text-sm font-medium hover:text-primary transition-colors" href="#">Partner with Us</a>
        </div>
      </div>
    </footer>
  );
}

