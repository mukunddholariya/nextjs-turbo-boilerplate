import base from './base.json' with { type: 'json' };

const strict: boolean = base.compilerOptions.strict;
const noUncheckedIndexedAccess: boolean =
  base.compilerOptions.noUncheckedIndexedAccess;

void [strict, noUncheckedIndexedAccess];
