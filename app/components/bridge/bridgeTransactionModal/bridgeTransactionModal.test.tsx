import type { AppChain } from '@/app/types/appMode';
import type { Token } from '@/app/types/token';

import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BridgeTransactionModal } from './bridgeTransactionModal';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const token: Token = {
  chainId: 7733,
  address: ZERO_ADDRESS,
  decimals: 18,
  symbol: 'ETH',
  name: 'Ether',
  isNative: true
};

const fromChain: AppChain = {
  id: 7733,
  name: 'tajir-testnet',
  icon: '',
  explorer: 'https://explorer.example',
  networkId: 62,
  isTestnet: true,
  rpcUrl: 'https://rpc.example',
  etaL1Minutes: 1,
  etaL2Minutes: 1,
  bridgeAddress: '0x00000000000000000000000000000000000000bb',
  nativeBridgeURL: 'https://bridge.example.com',
  gasToken: { symbol: 'tTJR', decimals: 18 },
  nativeCurrency: {
    address: ZERO_ADDRESS,
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
    logoURI: '',
    wethToken: '0x0000003f0000003F0000003F0000003f0000003f'
  }
};

const renderModal = (error: {
  message: string;
  code?: 'INSUFFICIENT_GAS';
  nativeGasBalance?: bigint;
}) =>
  render(
    <BridgeTransactionModal
      open
      onClose={() => {}}
      state={{ isExecuting: false, currentStep: 'error', error }}
      token={token}
      fromChainName={fromChain.name}
      toChainName="Sepolia"
      amount="0.000005"
      needsApproval={false}
      explorerUrl={fromChain.explorer}
      fromChain={fromChain}
    />
  );

describe('BridgeTransactionModal — failed bridge', () => {
  it('says the failure was gas, with the balance and the native bridge link', () => {
    renderModal({
      message: 'gas required exceeds allowance (0)',
      code: 'INSUFFICIENT_GAS',
      nativeGasBalance: BigInt(0)
    });

    expect(screen.getByText('Not enough gas')).toBeInTheDocument();
    expect(
      screen.getByText('You have 0 tTJR on tajir-testnet to pay for gas.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'native bridge' })).toHaveAttribute(
      'href',
      'https://bridge.example.com'
    );
    expect(screen.queryByText('Transaction failed')).not.toBeInTheDocument();
  });

  it('keeps the generic copy, and no native bridge link, for any other failure', () => {
    renderModal({ message: 'Internal JSON-RPC error.' });

    expect(screen.getByText('Transaction failed')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'native bridge' })).toBeNull();
  });
});
