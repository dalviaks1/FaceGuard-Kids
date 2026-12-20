interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  activeColor?: 'navy' | 'emerald' | 'coral';
  disabled?: boolean;
}

const COLOR_MAP = {
  navy: 'bg-[#0F1F3D]',
  emerald: 'bg-emerald-600',
  coral: 'bg-[#E14D43]',
};

export function ToggleSwitch({
  checked,
  onChange,
  label,
  activeColor = 'navy',
  disabled = false,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className="min-w-[48px] min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span
        className={`relative inline-flex h-[26px] w-[46px] items-center rounded-full transition-colors duration-200 ${
          checked ? COLOR_MAP[activeColor] : 'bg-slate-200'
        }`}
      >
        <span
          className={`inline-block h-[20px] w-[20px] transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}
