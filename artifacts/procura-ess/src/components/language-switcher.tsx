/**
 * LanguageSwitcher — compact locale dropdown for header (desktop) and mobile sheet.
 * Navigates to the locale-prefixed equivalent of the current page.
 */
import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ACTIVE_LOCALES, LOCALE_LABELS, LOCALE_FLAGS, type Locale } from '@/lib/locale';
import { useLocale } from '@/lib/locale-context';

interface LanguageSwitcherProps {
  /** Compact mode: show only flag + code. Default: flag + label. */
  compact?: boolean;
  /** Called before navigation — use to close a mobile sheet. */
  onSwitch?: () => void;
}

export function LanguageSwitcher({ compact = false, onSwitch }: LanguageSwitcherProps) {
  const { locale, switchLocale } = useLocale();

  function handleSwitch(next: Locale) {
    if (next === locale) return;
    onSwitch?.();
    trackEvent({ name: "language_changed", params: { locale: next } });
    switchLocale(next);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 gap-1.5 text-muted-foreground hover:text-foreground font-medium"
          aria-label={`Language: ${LOCALE_LABELS[locale]}. Click to change.`}
        >
          <Globe className="w-3.5 h-3.5 flex-shrink-0" aria-hidden />
          <span aria-hidden>{LOCALE_FLAGS[locale]}</span>
          <span className="text-xs">
            {compact ? locale.toUpperCase() : LOCALE_LABELS[locale]}
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-[160px]">
        {ACTIVE_LOCALES.map((loc) => (
          <DropdownMenuItem
            key={loc}
            onClick={() => handleSwitch(loc)}
            className={`gap-2 cursor-pointer ${loc === locale ? 'font-semibold text-foreground' : ''}`}
            aria-current={loc === locale ? 'true' : undefined}
          >
            <span aria-hidden>{LOCALE_FLAGS[loc]}</span>
            <span>{LOCALE_LABELS[loc]}</span>
            {loc === locale && (
              <span className="ml-auto text-xs text-muted-foreground">✓</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
