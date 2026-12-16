import type { BridgeExecutionState } from '@/app/types/bridge';

import { describe, expect, it } from 'vitest';

import { resolveBridgeTransactionModalContent } from './bridgeTransactionModalContent';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const fromChain = {
  name: 'tajir-testnet',
  gasToken: { symbol: 'tTJR', decimals: 18 },
  nativeBridgeURL: 'https://bridge.example.com',
  nativeCurrency: {
    address: ZERO_ADDRESS,
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
    logoURI: '',
    wethToken: '0x0000003f0000003F0000003F0000003f0000003f'
  }
};

const context = {
  tokenSymbol: 'ETH',
  amount: '0.000005',
  fromChainName: 'tajir-testnet',
  toChainName: 'Sepolia',
  fromChain
};

const errorState = (error: BridgeExecutionState['error']): BridgeExecutionState => ({
  isExecuting: false,
  currentStep: 'error',
  error
});

describe('resolveBridgeTransactionModalContent — failed bridge', () => {
  it("explains an INSUFFICIENT_GAS failure with the wallet's balance and the native bridge", () => {
    const content = resolveBridgeTransactionModalContent(
      errorState({
        message: 'gas required exceeds allowance (0)',
        code: 'INSUFFICIENT_GAS',
        nativeGasBalance: BigInt(0)
      }),
      context
    );

    expect(content).toMatchObject({
      mode: 'error',
      headline: 'Not enough gas',
      subheadline: 'You have 0 tTJR on tajir-testnet to pay for gas.',
      nativeBridgeUrl: 'https://bridge.example.com'
    });
  });

  it('has no native bridge link when the source chain declares no nativeBridgeURL', () => {
    const content = resolveBridgeTransactionModalContent(
      errorState({
        message: 'x',
        code: 'INSUFFICIENT_GAS',
        nativeGasBalance: BigInt(10) ** BigInt(14)
      }),
      { ...context, fromChain: { ...fromChain, nativeBridgeURL: undefined } }
    );

    expect(content.headline).toBe('Not enough gas');
    expect(content.subheadline).toBe('You have 0.0001 tTJR on tajir-testnet to pay for gas.');
    expect(content.nativeBridgeUrl).toBeUndefined();
  });

  it('only names the gas token when the balance could not be re-read', () => {
    const content = resolveBridgeTransactionModalContent(
      errorState({ message: 'insufficient funds', code: 'INSUFFICIENT_GAS' }),
      context
    );

    expect(content.subheadline).toBe("You don't have enough tTJR on tajir-testnet to pay for gas.");
  });

  it('keeps the generic copy for any other failure, even with a balance recorded', () => {
    const content = resolveBridgeTransactionModalContent(
      errorState({ message: 'Internal JSON-RPC error.', nativeGasBalance: BigInt(5) }),
      context
    );

    expect(content).toMatchObject({
      mode: 'error',
      headline: 'Transaction failed',
      subheadline: 'Something went wrong. Please try again.'
    });
    expect(content.nativeBridgeUrl).toBeUndefined();
  });

  it('keeps the rejection copy for a user rejection', () => {
    const content = resolveBridgeTransactionModalContent(
      errorState({ message: 'User rejected the request.' }),
      context
    );

    expect(content.headline).toBe('Transaction failed');
    expect(content.subheadline).toBe('You rejected the request.');
  });

  it('keeps the generic copy for INSUFFICIENT_GAS when the source chain is unknown', () => {
    const content = resolveBridgeTransactionModalContent(
      errorState({ message: 'x', code: 'INSUFFICIENT_GAS', nativeGasBalance: BigInt(0) }),
      { ...context, fromChain: undefined }
    );

    expect(content.headline).toBe('Transaction failed');
  });
});
