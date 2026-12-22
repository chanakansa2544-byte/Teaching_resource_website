/* ==========================================================================
   NetLab 21900-1005 — Supabase Client Singleton (v3.0.0)
   PUBLIC anon key ONLY. NEVER place a service_role key in client-side code.
   Real security is enforced by PostgreSQL RLS, triggers, and RPCs.
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};

  var SUPABASE_URL = 'https://oounpdqgimnvcoeoscos.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_yoWiqveE40gQzSBQbk1Z2A_CsThNMlh';
  var isConfigured = Boolean(
    SUPABASE_URL &&
    SUPABASE_PUBLISHABLE_KEY &&
    SUPABASE_PUBLISHABLE_KEY.indexOf('REPLACE_WITH_') !== 0
  );

  NetLab.SUPABASE_CONFIG = Object.freeze({
    url: SUPABASE_URL,
    isConfigured: isConfigured
  });

  if (global.supabase && typeof global.supabase.createClient === 'function') {
    var authOpts = {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true
    };
    try {
      if (global.sessionStorage) {
        authOpts.storage = global.sessionStorage;
      }
    } catch (e) {
      /* ignore sessionStorage access errors */
    }
    NetLab.db = global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: authOpts
    });
  } else {
    NetLab.db = null;
  }
})(window);
