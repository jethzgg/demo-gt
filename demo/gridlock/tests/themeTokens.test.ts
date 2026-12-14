import { describe, expect, it } from 'vitest';
import { contrastRatio, THEME_TOKENS } from '../src/ui/themeTokens';

describe('gridlock light mode & A/B Street theme tokens', () => {
  // Review Focus #4
  it('test_light_theme_tokens_meet_wcag_aa_contrast', () => {
    expect(contrastRatio(THEME_TOKENS.textPrimary, THEME_TOKENS.bgPage)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.textPrimary, THEME_TOKENS.surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.textSecondary, THEME_TOKENS.surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.textMuted, THEME_TOKENS.bgPage)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', THEME_TOKENS.primaryRed)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.telemetryBlue, THEME_TOKENS.surfaceHud)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(THEME_TOKENS.signalGreenText, THEME_TOKENS.surfaceHud)).toBeGreaterThanOrEqual(4.5);
  });

  it('uses Be Vietnam Pro and Fira Code fonts', () => {
    expect(THEME_TOKENS.fontSans).toContain('Be Vietnam Pro');
    expect(THEME_TOKENS.fontMono).toContain('Fira Code');
  });
});
