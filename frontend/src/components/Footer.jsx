import React from "react";

// Shared footer used on every page (Peacock Travel design).
export default function Footer() {
  const links = ["Privacy Policy", "Terms of Service", "Contact Us", "Concierge Support"];
  return (
    <footer className="bg-[#0e1415] text-[#dee3e5] py-16 mt-section-gap">
      <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="flex flex-col gap-4">
            <span className="text-[20px] font-bold text-surface">Peacock Travel</span>
            <p className="text-[16px] text-surface-variant/80">Elevating the standards of global travel.</p>
          </div>
          <div className="md:col-span-2 flex flex-wrap gap-x-12 gap-y-4">
            {links.map((l) => (
              <a key={l} href="#" className="text-[16px] text-surface-variant hover:text-primary-fixed transition-colors">
                {l}
              </a>
            ))}
          </div>
          <div className="flex md:justify-end gap-4">
            {["public", "alternate_email", "chat"].map((icon) => (
              <a
                key={icon}
                href="#"
                className="w-10 h-10 rounded-full bg-surface-container-highest/10 flex items-center justify-center hover:bg-primary-fixed hover:text-on-primary-fixed text-surface-variant transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">{icon}</span>
              </a>
            ))}
          </div>
        </div>
        <div className="pt-8 border-t border-surface-variant/20">
          <p className="text-[16px] text-surface-variant/60">© 2024 Peacock Travel. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
