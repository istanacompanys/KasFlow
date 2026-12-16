export function formatRupiah(
  amount: number,
  options?: { showSign?: boolean; compact?: boolean }
): string {
  const isNegative = amount < 0;
  const abs = Math.abs(Math.round(amount));

  if (options?.compact) {
    if (abs >= 1_000_000_000) {
      const val = (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return `${isNegative ? '-' : options.showSign && amount > 0 ? '+' : ''}Rp ${val} M`;
    }
    if (abs >= 1_000_000) {
      const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return `${isNegative ? '-' : options.showSign && amount > 0 ? '+' : ''}Rp ${val} jt`;
    }
    if (abs >= 1_000) {
      const val = Math.round(abs / 1_000);
      return `${isNegative ? '-' : options.showSign && amount > 0 ? '+' : ''}Rp ${val} rb`;
    }
  }

  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  const sign = isNegative ? '-' : options?.showSign && amount > 0 ? '+' : '';
  return `${sign}Rp ${formatted}`;
}

export function parseRupiah(input: string): number {
  const cleaned = input.replace(/[^\d,-]/g, '').replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Evaluates simple arithmetic expressions safely (e.g., "15000+5000", "25000*2-5000").
 * Returns null if the expression is invalid or unsafe.
 */
export function evaluateArithmeticExpression(raw: string): number | null {
  const normalized = raw
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '');

  if (!normalized || !/^[0-9+\-*/().]+$/.test(normalized)) {
    return null;
  }

  try {
    const tokens = normalized.match(/(\d+(?:\.\d+)?|[+\-*/()])/g);
    if (!tokens) return null;

    let index = 0;

    const parseExpression = (): number => {
      let value = parseTerm();
      while (index < tokens.length && (tokens[index] === '+' || tokens[index] === '-')) {
        const op = tokens[index++];
        const right = parseTerm();
        value = op === '+' ? value + right : value - right;
      }
      return value;
    };

    const parseTerm = (): number => {
      let value = parseFactor();
      while (index < tokens.length && (tokens[index] === '*' || tokens[index] === '/')) {
        const op = tokens[index++];
        const right = parseFactor();
        if (op === '/' && right === 0) throw new Error('Division by zero');
        value = op === '*' ? value * right : value / right;
      }
      return value;
    };

    const parseFactor = (): number => {
      const token = tokens[index];
      if (token === '+') {
        index++;
        return parseFactor();
      }
      if (token === '-') {
        index++;
        return -parseFactor();
      }
      if (token === '(') {
        index++;
        const value = parseExpression();
        if (tokens[index] !== ')') throw new Error('Mismatched parenthesis');
        index++;
        return value;
      }
      if (!token || !/^\d+(?:\.\d+)?$/.test(token)) {
        throw new Error('Unexpected token');
      }
      index++;
      return Number(token);
    };

    const result = parseExpression();
    if (index !== tokens.length || !Number.isFinite(result)) {
      return null;
    }
    return Math.round(result);
  } catch {
    return null;
  }
}
