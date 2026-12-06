// Brand pieces shared by the portal header, login pages and landing page.

export function Tricolor() {
  return (
    <div className="relative flex h-1 shrink-0" aria-hidden="true">
      <span className="flex-1 bg-saffron" />
      <span className="flex-1 bg-white" />
      <span className="flex-1 bg-india-green" />
    </div>
  );
}

// The background photo's licence (GODL-India) requires attribution wherever it is shown.
export function PhotoCredit({ className = "" }) {
  return (
    <p className={`text-[11px] ${className}`}>
      Photo: HAL Tejas, Ministry of Defence, Government of India (
      <a className="underline" href="https://commons.wikimedia.org/wiki/File:HAL_Tejas_(LA-5018)_of_Squadron_18_Flying_Bullets.jpg" target="_blank" rel="noreferrer">
        GODL-India
      </a>
      )
    </p>
  );
}
