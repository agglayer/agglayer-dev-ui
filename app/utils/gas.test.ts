import type { AppChain } from '@/app/types/appMode';

import { describe, expect, it } from 'vitest';

import {
  GENERIC_GAS_TOKEN_LABEL,
  getGasToken,
  getInsufficientGasMessage,
  hasCustomGasToken,
  isGasInsufficient
} from './gas';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const WETH_ADDRESS = '0x0000003f0000003F0000003F0000003f0000003f';

const makeChain = (
  overrides: { wethToken?: string; gasToken?: AppChain['gasToken']; name?: string } = {}
) => ({
  name: overrides.name ?? 'Example Chain',
  gasToken: overrides.gasToken,
  nativeCurrency: {
    address: ZERO_ADDRESS,
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
    logoURI: '',
    wethToken: overrides.wethToken ?? ZERO_ADDRESS
  }
});

describe('hasCustomGasToken', () => {
  it('is false when currency.wethToken is the zero address', () => {
    expect(hasCustomGasToken(makeChain())).toBe(false);
  });

  it('is true when currency.wethToken is a non-zero address', () => {
    expect(hasCustomGasToken(makeChain({ wethToken: WETH_ADDRESS }))).toBe(true);
  });
});

describe('getGasToken — symbol fallback', () => {
  it('uses gasToken when the chain declares one', () => {
    const chain = makeChain({
      wethToken: WETH_ADDRESS,
      gasToken: { symbol: 'tTJR', decimals: 18 }
    });
    expect(getGasToken(chain)).toEqual({ symbol: 'tTJR', decimals: 18 });
  });

  it('prefers gasToken over currency even on a standard chain', () => {
    const chain = makeChain({ gasToken: { symbol: 'GAS', decimals: 6 } });
    expect(getGasToken(chain)).toEqual({ symbol: 'GAS', decimals: 6 });
  });

  it('falls back to currency when gasToken is absent and wethToken is not set', () => {
    expect(getGasToken(makeChain())).toEqual({ symbol: 'ETH', decimals: 18 });
  });

  it('has no symbol when gasToken is absent and wethToken is set (currency describes WETH)', () => {
    expect(getGasToken(makeChain({ wethToken: WETH_ADDRESS })).symbol).toBeUndefined();
  });
});

describe('getInsufficientGasMessage', () => {
  it('names the gas token symbol and the chain', () => {
    const chain = makeChain({
      name: 'tajir-testnet',
      wethToken: WETH_ADDRESS,
      gasToken: { symbol: 'tTJR', decimals: 18 }
    });
    expect(getInsufficientGasMessage(chain)).toBe('You need tTJR on tajir-testnet to pay for gas');
  });

  it('uses the currency symbol on a standard chain', () => {
    expect(getInsufficientGasMessage(makeChain({ name: 'Sepolia' }))).toBe(
      'You need ETH on Sepolia to pay for gas'
    );
  });

  it('uses the generic wording on a custom gas token chain without gasToken', () => {
    const chain = makeChain({ name: 'tajir-testnet', wethToken: WETH_ADDRESS });
    expect(getInsufficientGasMessage(chain)).toBe(
      `You need ${GENERIC_GAS_TOKEN_LABEL} on tajir-testnet to pay for gas`
    );
  });
});

describe('isGasInsufficient', () => {
  it('is false when the balance is unknown (loading or failed read)', () => {
    expect(isGasInsufficient({ nativeBalance: undefined, gasCost: BigInt(100) })).toBe(false);
  });

  it('is true for a zero balance, with or without an estimate', () => {
    expect(isGasInsufficient({ nativeBalance: BigInt(0) })).toBe(true);
    expect(isGasInsufficient({ nativeBalance: BigInt(0), gasCost: BigInt(0) })).toBe(true);
    expect(isGasInsufficient({ nativeBalance: BigInt(0), gasCost: BigInt(100) })).toBe(true);
  });

  it('is true when the balance is below the estimated gas cost', () => {
    expect(isGasInsufficient({ nativeBalance: BigInt(99), gasCost: BigInt(100) })).toBe(true);
  });

  it('is false when the balance covers the estimated gas cost exactly', () => {
    expect(isGasInsufficient({ nativeBalance: BigInt(100), gasCost: BigInt(100) })).toBe(false);
  });

  it('falls back to the zero-balance rule when there is no estimate', () => {
    expect(isGasInsufficient({ nativeBalance: BigInt(1) })).toBe(false);
    expect(isGasInsufficient({ nativeBalance: BigInt(1), gasCost: undefined })).toBe(false);
  });

  it('accounts for value + gas when the transaction sends native value', () => {
    const gasCost = BigInt(100);
    expect(isGasInsufficient({ nativeBalance: BigInt(1000), gasCost, value: BigInt(900) })).toBe(
      false
    );
    expect(isGasInsufficient({ nativeBalance: BigInt(1000), gasCost, value: BigInt(901) })).toBe(
      true
    );
  });
});
