const DAY = 24 * 60 * 60 * 1000;

function board(source, licence, extra = {}) {
  const key = source + '_' + licence;
  return {
    namespace: key,
    source_board: source,
    licence_type: licence,
    agreementEnv: source.toUpperCase() + '_' + licence.toUpperCase() + '_AGREEMENT_ID',
    agreementPlaceholder: 'pending-' + key,
    credentialEnv: source.toUpperCase() + '_' + licence.toUpperCase() + '_TOKEN',
    syncEveryMinutes: extra.syncEveryMinutes,
    reconcile: 'daily',
    maxDisplayAgeMs: DAY,
    disclaimer: extra.disclaimer,
    placeholder: extra.placeholder === true,
    retentionMs: extra.retentionMs || null,
    noPooling: extra.noPooling === true,
    accessLogMonths: extra.accessLogMonths || 0,
  };
}

export const BOARD_CATALOG = {
  trreb_idx: board('trreb', 'idx', {
    syncEveryMinutes: 15,
    disclaimer: 'TRREB IDX. Listing information is courtesy of the listing brokerage and is deemed reliable but not guaranteed.',
  }),
  trreb_vow: board('trreb', 'vow', {
    syncEveryMinutes: 15,
    disclaimer: 'TRREB VOW. Signed-in use only. Listing information is courtesy of the listing brokerage and is deemed reliable but not guaranteed.',
  }),
  sarnia_idx: board('sarnia', 'idx', {
    syncEveryMinutes: 30,
    placeholder: true,
    retentionMs: DAY,
    noPooling: true,
    accessLogMonths: 12,
    disclaimer: 'Sarnia IDX. Records stay separate from other boards, are kept no longer than 24 hours, and are courtesy of the listing brokerage.',
  }),
  sarnia_vow: board('sarnia', 'vow', {
    syncEveryMinutes: 30,
    placeholder: true,
    retentionMs: DAY,
    noPooling: true,
    accessLogMonths: 12,
    disclaimer: 'Sarnia VOW. Signed-in use only. Records stay separate from other boards and are kept no longer than 24 hours.',
  }),
  ck_idx: board('ck', 'idx', {
    syncEveryMinutes: 60,
    placeholder: true,
    disclaimer: 'Chatham-Kent IDX. Listing information is courtesy of the listing brokerage and is deemed reliable but not guaranteed.',
  }),
  ck_vow: board('ck', 'vow', {
    syncEveryMinutes: 60,
    placeholder: true,
    disclaimer: 'Chatham-Kent VOW. Signed-in use only. Listing information is courtesy of the listing brokerage.',
  }),
  cornerstone_idx: board('cornerstone', 'idx', {
    syncEveryMinutes: 45,
    placeholder: true,
    disclaimer: 'Cornerstone IDX. Listing information is courtesy of the listing brokerage and is deemed reliable but not guaranteed.',
  }),
  cornerstone_vow: board('cornerstone', 'vow', {
    syncEveryMinutes: 45,
    placeholder: true,
    disclaimer: 'Cornerstone VOW. Signed-in use only. Listing information is courtesy of the listing brokerage.',
  }),
};
