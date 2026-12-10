const SUPPORTED_CURRENCIES = ['BDT', 'USD'] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export const MIN_BUDGET_MINOR = 10_000;
export const MAX_BUDGET_MINOR = 50_000_000;

export class Money {
    private constructor(
        private readonly amountMinor: number,
        private readonly currency: CurrencyCode,
    ) { }

    static fromDecimal(amount: number, currency: string = 'BDT'): Money {
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new Error('Money amount must be a positive finite number');
        }

        const normalizedCurrency = currency.toUpperCase();

        if (!SUPPORTED_CURRENCIES.includes(normalizedCurrency as CurrencyCode)) {
            throw new Error(`Unsupported currency: ${currency}`);
        }

        const amountMinor = Math.round(amount * 100);
        
        if (amountMinor < MIN_BUDGET_MINOR || amountMinor > MAX_BUDGET_MINOR) {
            throw new Error(
                `Budget must be between ${MIN_BUDGET_MINOR / 100} and ${MAX_BUDGET_MINOR / 100} ${normalizedCurrency} (TASK-005)`,
            );
        }
        return new Money(amountMinor, normalizedCurrency as CurrencyCode);
    }

    static fromMinor(amountMinor: number, currency: string): Money {
        return new Money(amountMinor, currency.toUpperCase() as CurrencyCode);
    }

    toDecimal(): number {
        return this.amountMinor / 100;
    }

    toMinor(): number {
        return this.amountMinor;
    }

    get currencyCode(): CurrencyCode {
        return this.currency;
    }

    equals(other: Money): boolean {
        return this.amountMinor === other.amountMinor && this.currency === other.currency;
    }

    toString(): string {
        return `${this.currency} ${this.toDecimal().toFixed(2)}`;
    }
}
