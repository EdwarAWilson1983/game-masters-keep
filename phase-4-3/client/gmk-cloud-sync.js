/* Game Master's Keep — Phase 4.3 opt-in cloud sync.
   Local browser storage remains the working copy. Cloud sync is enabled only
   after an explicit user action and only for the currently signed-in account. */
(() => {
  const $ = (id) => document.getElementById(id);
  const BASE_KEY = 'gmk-phase-4-3-cloud-sync-isolated-v2';
  let signedInUser = null;
  let busy = false;
  let rerunRequested = false;
  let timer = null;
  
  let sessionGeneration = 0;
  const pendingDeletes = new Set();

  function captureSession() {
    if (!signedInUser?.id) {
      throw new Error('No authenticated account.');
    }

    return {
      accountId: String(signedInUser.id),
      generation: sessionGeneration
    };
  }

  function isCurrentSession(session) {
    return !!signedInUser?.id &&
      String(signedInUser.id) === session.accountId &&
      sessionGeneration === session.generation;
  }

  function verifySession(session) {
    if (!isCurrentSession(session)) {
      throw new Error('Account changed. Cloud operation cancelled.');
    }
  }

  function accountKey() {
    const identity = signedInUser?.id;
    if (!identity) return null;
    return `${BASE_KEY}:${identity}`;
  }
  function savePendingDeletes() {
  const key = accountKey();
  if (!key) return;

  localStorage.setItem(
    `${key}:pendingDeletes`,
    JSON.stringify([...pendingDeletes])
  );
}

function loadPendingDeletes() {
  pendingDeletes.clear();

  const key = accountKey();
  if (!key) return;

  try {
    const saved = JSON.parse(
      localStorage.getItem(`${key}:pendingDeletes`) || '[]'
    );

    if (Array.isArray(saved)) {
      for (const id of saved) {
        if (typeof id === 'string' && id) {
          pendingDeletes.add(id);
        }
      }
    }
  } catch {
    pendingDeletes.clear();
    status('Could not restore pending cloud deletions.', 'error');
  }
}
  function enabled() {
    const key = accountKey();
    if (!key) return false;

    return localStorage.getItem(`${key}:enabled`) === 'true';
  }

  function setEnabled(value) {
    const key = accountKey();

    if (!key) {
      throw new Error('No authenticated account.');
    }

    localStorage.setItem(`${key}:enabled`, value ? 'true' : 'false');
  }
  function fingerprintsKey() {
    const key = accountKey();

    if (!key) {
      throw new Error('No authenticated account.');
    }

    return `${key}:fingerprints`;
  }
  function readFingerprints() {
    try { return JSON.parse(localStorage.getItem(fingerprintsKey()) || '{}'); }
    catch { return {}; }
  }
  function writeFingerprints(value) {
    localStorage.setItem(fingerprintsKey(), JSON.stringify(value));
  }
  function status(message, kind = 'info') {
    const el = $('cloudSyncStatus');
    if (!el) return;
    el.textContent = message;
    el.dataset.kind = kind;
  }
  function buttons() {
    const configured = !!window.GMKCloud?.configured;
    const signedIn = !!signedInUser?.id;
    if ($('cloudCheckButton')) $('cloudCheckButton').disabled = !configured || busy;
    if ($('cloudEnableButton')) {
      $('cloudEnableButton').disabled = !configured || !signedIn || busy;
      $('cloudEnableButton').textContent = enabled() ? 'Pause cloud sync' : 'Enable cloud sync';
    }
    if ($('cloudImportButton')) $('cloudImportButton').disabled = !configured || !signedIn || busy;
    if (!configured) status('Cloud API not configured yet. The database migration is complete, but the Neon Function must be deployed and its URL added to the browser client.', 'warning');
    else if (!signedIn) status('Sign in to check or connect your cloud campaigns.', 'info');
    else if (enabled()) status('Cloud sync is enabled for this signed-in account. Local browser storage remains the working copy.', 'success');
    else status('Cloud API is configured. Cloud sync is currently off; your local campaigns are unchanged.', 'info');
  }
  function setBusy(value) {
    busy = value;
    const configured = !!window.GMKCloud?.configured;
    if ($('cloudCheckButton')) $('cloudCheckButton').disabled = !configured || busy;
    if ($('cloudEnableButton')) {
      $('cloudEnableButton').disabled = !configured || !signedInUser?.id || busy;
      $('cloudEnableButton').textContent = enabled() ? 'Pause cloud sync' : 'Enable cloud sync';
    }
    if ($('cloudImportButton')) $('cloudImportButton').disabled = !configured || !signedInUser?.id || busy;
  }
  function campaigns() {
    const list = window.GMKCampaignBridge?.getCampaigns?.();
    if (!Array.isArray(list)) throw new Error('The campaign workspace is not ready. Refresh the page and try again.');
    return list;
  }
  function stablePayload(campaign) {
    const source = JSON.stringify(window.GMKCloud.payloadForCampaign(campaign));
    let a = 2166136261, b = 2246822519;
    for (let i = 0; i < source.length; i++) {
      const code = source.charCodeAt(i);
      a = Math.imul(a ^ code, 16777619);
      b = Math.imul(b ^ (code + i), 3266489917);
    }
    return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}-${source.length}`;
  }

  async function checkConnection() {
    if (busy) return;
    const generation = sessionGeneration;
    setBusy(true);
    status('Checking the Neon Function and database…');
    try {
      const result = await window.GMKCloud.health();
      if (generation !== sessionGeneration) return;
      if (result?.status !== 'ok' || result?.database !== 'connected') throw new Error('The API responded, but the database health check did not pass.');
      status('Connected: Neon Function and database are responding.', 'success');
    } catch (error) {
      if (generation === sessionGeneration) status(error.message || 'Could not reach the Neon Function.', 'error');
    } finally { if (generation === sessionGeneration) finishOperation(); }
  }

  async function syncLocalCampaigns({ firstRun = false } = {}) {
    const session = captureSession();

    if (!window.GMKCloud?.configured) {
      throw new Error('The cloud API URL has not been configured yet.');
    }

    const local = JSON.parse(JSON.stringify(campaigns()));
    const remote = await window.GMKCloud.listCampaigns();
    verifySession(session);

    const remoteByLocalId = new Map(
      remote.map(c => [String(c.id), c])
    );

    const fingerprints = readFingerprints();
    let changed = 0;

    for (const campaign of local) {
      verifySession(session);

      const localId = String(campaign.id);
      if (!campaigns().some(c => String(c.id) === localId)) continue;
      const fingerprint = stablePayload(campaign);
      const remoteCampaign = remoteByLocalId.get(localId);

      if (remoteCampaign && fingerprints[localId] === fingerprint) {
        continue;
      }

      if (remoteCampaign) {
        await window.GMKCloud.updateCampaign(
          remoteCampaign._cloudId, { ...campaign, _cloudId: remoteCampaign._cloudId }
        );
      } else {
        await window.GMKCloud.createCampaign({ ...campaign, _cloudId: undefined });
      }

      verifySession(session);
      fingerprints[localId] = fingerprint;
      changed++;
    }

    verifySession(session);
    writeFingerprints(fingerprints);

    return {
      total: local.length,
      changed,
      remoteCount: remote.length,
      firstRun
    };
  }
    
  function finishOperation() {
    setBusy(false);
    if (pendingDeletes.size && enabled()) {
      void drainDeletes();
    } else if (rerunRequested) {
      rerunRequested = false;
      scheduleSync();
    }
  }

  async function runSync(firstRun = false) {
    if (!signedInUser?.id || !enabled()) return;
    const session = captureSession();
    if (busy) { rerunRequested = true; return; }
    setBusy(true);
    status(firstRun ? 'Preparing your local campaigns for their first cloud sync…' : 'Saving campaign changes to the cloud…');
    try {
      const result = await syncLocalCampaigns({ firstRun });
      verifySession(session);
      status(result.changed
        ? `${result.changed} campaign${result.changed === 1 ? '' : 's'} synced. ${result.total} local campaign${result.total === 1 ? '' : 's'} checked.`
              : result.total === 1
        ? 'Your local campaign is up to date in the cloud.'
        : `All ${result.total} local campaigns are up to date in the cloud.`,
        'success');
    } catch (error) {
      if (isCurrentSession(session)) status(error.message || 'Cloud sync failed. Your local changes remain saved in this browser.', 'error');
    } finally {
      if (isCurrentSession(session)) finishOperation();
    }
  }

  function scheduleSync() {
    if (!signedInUser?.id || !enabled()) return;

    const session = captureSession();

    clearTimeout(timer);

    timer = setTimeout(() => {
      if (!isCurrentSession(session)) return;

      timer = null;

      if (!enabled()) return;

      if (pendingDeletes.size) {
  rerunRequested = true;
  void drainDeletes();
} else {
  runSync(false);
}
    }, 900);
  }

  async function importCloudOnlyCampaigns() {
    if (busy || !signedInUser?.id) return;

    const session = captureSession();

    setBusy(true);
    status('Checking for campaigns that exist only in the cloud...');

    try {
      const remote = await window.GMKCloud.listCampaigns();
      verifySession(session);

      const local = campaigns();
      const known = new Set(local.map(c => String(c.id)));
      const additions = remote.filter(c =>
  !known.has(String(c.id)) &&
  !pendingDeletes.has(String(c.id))
);

      if (!additions.length) {
        status('No cloud-only campaigns were found. Your local campaigns were not changed.', 'success');
        return;
      }

      const merged = [...additions, ...local];

      verifySession(session);
      window.GMKCampaignBridge.replaceCampaigns(merged);

      verifySession(session);
      const fingerprints = readFingerprints();

      for (const campaign of additions) {
        fingerprints[String(campaign.id)] = stablePayload(campaign);
      }

      writeFingerprints(fingerprints);

      status(`${additions.length} cloud campaign(s) added to this browser. Image files are not included in this phase.`, 'success');

    } catch (error) {
      if (isCurrentSession(session)) {
        status(error.message || 'Could not import cloud campaigns.', 'error');
      }
    } finally {
      if (isCurrentSession(session)) finishOperation();
    }
  }

  $('cloudCheckButton')?.addEventListener('click', checkConnection);
  $('cloudEnableButton')?.addEventListener('click', async () => {
    if (busy || !signedInUser?.id) return;
    const session = captureSession();
    if (enabled()) {
      clearTimeout(timer);
      timer = null;
      rerunRequested = false;
      setEnabled(false);
      status('Cloud sync paused. Your local campaigns and existing cloud copies are unchanged.', 'info');
      buttons();
      return;
    }
    setBusy(true);
    status('Uploading your local campaign records. Existing cloud records with matching local IDs will be updated.');
    try {
      const result = await syncLocalCampaigns({ firstRun: true });
      verifySession(session);
      setEnabled(true);
      rerunRequested = true;
      status(`Cloud sync enabled. ${result.changed} campaign${result.changed === 1 ? '' : 's'} uploaded or updated.`, 'success');
    } catch (error) {
      if (isCurrentSession(session)) status(error.message || 'Cloud sync could not be enabled. Local data remains unchanged.', 'error');
    } finally { if (isCurrentSession(session)) finishOperation(); }
  });
  $('cloudImportButton')?.addEventListener('click', importCloudOnlyCampaigns);

  document.addEventListener('gmk:authenticated', event => {
    sessionGeneration++;
    clearTimeout(timer);
    timer = null;
    rerunRequested = false;
    pendingDeletes.clear();
    busy = false;
    signedInUser = event.detail?.user || null;
    loadPendingDeletes();
    buttons();
    scheduleSync();
  });

  document.addEventListener('gmk:signed-out', () => {
    sessionGeneration++;
    signedInUser = null;
    clearTimeout(timer);
    timer = null;
    rerunRequested = false;
    pendingDeletes.clear();
    busy = false;
    buttons();
  });
  document.addEventListener('gmk:campaigns-changed', () => {
    if (busy && signedInUser?.id) rerunRequested = true;
    else scheduleSync();
  });
  document.addEventListener('gmk:campaign-deleted', event => {
    if (!signedInUser?.id || !enabled() || !window.GMKCloud?.configured) return;
    const localId = String(event.detail?.id || '');
    if (!localId) return;
    pendingDeletes.add(localId);
    savePendingDeletes();
    if (!busy) void drainDeletes();
  });
window.addEventListener('online', () => {
  if (!signedInUser?.id || !enabled() ||
      !window.GMKCloud?.configured) return;

  if (busy) {
    rerunRequested = true;
    return;
  }

  if (pendingDeletes.size) {
    void drainDeletes();
  } else {
    scheduleSync();
  }
});
  async function drainDeletes() {
    if (busy || !enabled() || !signedInUser?.id) return;
    const session = captureSession();
    setBusy(true);
    try {
      while (pendingDeletes.size) {
        verifySession(session);
        const localId = pendingDeletes.values().next().value;
       
        const remote = await window.GMKCloud.listCampaigns();
        verifySession(session);
        if (campaigns().some(c => String(c.id) === localId)) {
  pendingDeletes.delete(localId);
  savePendingDeletes();
  continue;
}
        const match = remote.find(c => String(c.id) === localId);
        if (match) {
          await window.GMKCloud.deleteCampaign(match._cloudId);
          verifySession(session);
        }
        const fingerprints = readFingerprints();
        delete fingerprints[localId];
        writeFingerprints(fingerprints);
        pendingDeletes.delete(localId);
        savePendingDeletes();
        status('The deleted campaign was also removed from the cloud.', 'success');
      }
    } catch (error) {
      if (isCurrentSession(session)) status(`Cloud deletion could not be completed: ${error.message}`, 'error');
    } finally {
  if (isCurrentSession(session)) {
    if (pendingDeletes.size) {
      setBusy(false);
    } else {
      finishOperation();
    }
  }
}
  }

  buttons();
})();