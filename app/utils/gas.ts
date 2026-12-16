import type { AppChain } from '@/app/types/appMode';

import { ZERO_ADDRESS } from '@/app/types/bridge';
import { normalize } from '@/app/utils/format';

type GasTokenChain = Pick<AppChain, 'gasToken' | 'nativeCurrency'>;

// Wording used when a chain's gas token can't be named: a custom gas token
// chain (currency.wethToken set) that doesn't declare `gasToken`.
export const GENERIC_GAS_TOKEN_LABEL = 'the native gas token';

// True on a custom gas token chain, i.e. when config.json's
// chains.<key>.currency.wethToken is set to a non-zero address. On such a
// chain `nativeCurrency` describes the bridge's WETH, NOT the token the
// wallet pays gas in -- see config/configSchema.mjs's wethToken comment.
export const hasCustomGasToken = (chain: Pick<AppChain, 'nativeCurrency'>): boolean =>
  Boolean(chain.nativeCurrency.wethToken) &&
  normalize(chain.nativeCurrency.wethToken) !== normalize(ZERO_ADDRESS);

// The token a wallet pays gas in on `chain`. `symbol` is undefined when it
// can't be known: config.json's chains.<key>.gasToken wins when set;
// otherwise `currency` is the gas token as long as currency.wethToken is
// unset; otherwise (custom gas token chain without `gasToken`) the symbol is
// unknown and callers fall back to GENERIC_GAS_TOKEN_LABEL.
export const getGasToken = (chain: GasTokenChain): { symbol?: string; decimals: number } => {
  if (chain.gasToken) return chain.gasToken;
  if (!hasCustomGasToken(chain)) {
    return { symbol: chain.nativeCurrency.symbol, decimals: chain.nativeCurrency.decimals };
  }
  return { decimals: chain.nativeCurrency.decimals };
};

// Hand-authored, user-facing: shown verbatim by the bridge form and by the
// manual claim's result modal.
export const getInsufficientGasMessage = (chain: GasTokenChain & Pick<AppChain, 'name'>): string =>
  `You need ${getGasToken(chain).symbol ?? GENERIC_GAS_TOKEN_LABEL} on ${chain.name} to pay for gas`;

// Whether a wallet holding `nativeBalance` (wei of the REAL native gas token
// on the chain sending the transaction) can't pay for a transaction that
// costs `gasCost` in gas and sends `value` as msg.value.
//
// - Unknown balance (still loading, or the read failed): never insufficient.
//   A failed read must not block the user.
// - Zero balance: always insufficient -- no transaction can be paid for.
// - Otherwise insufficient only when the balance is below value + gasCost.
//   An unknown/failed estimate is passed as `gasCost` undefined (or 0), which
//   reduces this to the "zero balance" rule above plus `value` alone.
export const isGasInsufficient = (params: {
  nativeBalance: bigint | undefined;
  gasCost?: bigint;
  value?: bigint;
}): boolean => {
  const { nativeBalance, gasCost = BigInt(0), value = BigInt(0) } = params;
  if (nativeBalance === undefined) return false;
  if (nativeBalance === BigInt(0)) return true;
  return nativeBalance < value + gasCost;
};
