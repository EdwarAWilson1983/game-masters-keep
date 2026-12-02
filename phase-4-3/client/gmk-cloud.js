/* Game Master's Keep — Phase 4.3 browser API client.
   Configure API_BASE_URL only after the Neon Function has been deployed. */
(() => {
 const API_BASE_URL = 'https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/';
  const configured = !API_BASE_URL.includes('YOUR-DEPLOYED-NEON-FUNCTION-URL');

  function stripBinaryAssets(value) {
    if (Array.isArray(value)) return value.map(stripBinaryAssets);
    if (!value || typeof value !== 'object') {
      if (typeof value === 'string' && /^data:image\/[a-z0-9.+-]+;base64,/i.test(value)) return null;
      return value;
    }
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      // Artwork, portraits and map images are deliberately kept in this browser
      // until the private Object Storage upload/download routes are implemented.
      if (typeof item === 'string' && /^data:image\/[a-z0-9.+-]+;base64,/i.test(item)) {
        result[key] = null;
      } else {
        result[key] = stripBinaryAssets(item);
      }
    }
    return result;
  }

  function campaignPayload(campaign) {
    const { id, created, updated, owner_id, ownerId, _cloudId, ...rest } = campaign || {};
    const { name, universe, status, premise, ...workspace } = rest;
    workspace._gmkLocalId = String(id || campaign?._gmkLocalId || '');
    return {
      name,
      universe: ({ fantasy: 'puma', starfleet: 'starfleet', galaxy: 'galactic_adventures' })[universe] || universe,
      status,
      premise,
      campaignData: stripBinaryAssets(workspace),
    };
  }

  function normalizeCampaign(campaign) {
    const { campaign_data, campaignData, ...record } = campaign || {};
const workspace = {
  ...(campaign_data || campaignData || {}),
  ...record
};
const localId = workspace._gmkLocalId || campaign?.id;
    return {
      ...workspace,
      id: String(localId), universe: ({ puma: 'fantasy', starfleet: 'starfleet', galactic_adventures: 'galaxy' })[workspace.universe] || workspace.universe,
      _gmkLocalId: String(localId),
      _cloudId: campaign?.id,
      created: workspace.created || workspace.created_at || workspace.createdAt,
updated: workspace.updated || workspace.updated_at || workspace.updatedAt,
      sessions: Array.isArray(workspace.sessions) ? workspace.sessions : [],
      characters: Array.isArray(workspace.characters) ? workspace.characters : [],
      combatEncounters: Array.isArray(workspace.combatEncounters) ? workspace.combatEncounters : [],
      artworks: Array.isArray(workspace.artworks) ? workspace.artworks : [],
      npcs: Array.isArray(workspace.npcs) ? workspace.npcs : [],
      customCreatures: Array.isArray(workspace.customCreatures) ? workspace.customCreatures : [],
      savedEncounters: Array.isArray(workspace.savedEncounters) ? workspace.savedEncounters : [],
      customItems: Array.isArray(workspace.customItems) ? workspace.customItems : [],
      adventures: Array.isArray(workspace.adventures) ? workspace.adventures : [],
      places: Array.isArray(workspace.places) ? workspace.places : [],
      factions: Array.isArray(workspace.factions) ? workspace.factions : [],
    };
  }

    let activeAccountId = null;
  let accountGeneration = 0;

  document.addEventListener('gmk:authenticated', event => {
    activeAccountId = event.detail?.user?.id || null;
    accountGeneration++;
  });

  document.addEventListener('gmk:signed-out', () => {
    activeAccountId = null;
    accountGeneration++;
  });

  async function request(path, options = {}) {
    if (!configured) {
      throw new Error('Cloud API is not configured.');
    }

    if (!window.GMKAuth?.getAccessToken || !activeAccountId) {
      throw new Error('Please sign in before accessing cloud campaigns.');
    }

    const accountId = String(activeAccountId);
    const generation = accountGeneration;

    function verifyAccount() {
      if (
        String(activeAccountId) !== accountId ||
        accountGeneration !== generation
      ) {
        throw new Error('Account changed. Cloud operation cancelled.');
      }
    }

    const token = await window.GMKAuth.getAccessToken();
    verifyAccount();

    const claims = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
    );

    if (String(claims.sub) !== accountId) {
      throw new Error('Cloud authentication account mismatch.');
    }

    const response = await fetch(
      `${API_BASE_URL.replace(/\/$/, '')}${path}`,
      {
        ...options,
        headers: {
          authorization: `Bearer ${token}`,
          ...(options.body ? { 'content-type': 'application/json' } : {}),
          ...(options.headers || {}),
        },
        cache: 'no-store',
      }
    );

    verifyAccount();

    const payload = await response.json().catch(() => ({}));
    verifyAccount();

    if (!response.ok) {
      throw new Error(
        payload.error || `Cloud request failed (${response.status}).`
      );
    }

    return payload;
  }

  window.GMKCloud = Object.freeze({
    get configured() { return configured; },
    health: async () => {
      if (!configured) throw new Error('The Game Master’s Keep cloud API URL has not been configured.');
      const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/health`, { cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || `Health check failed (${response.status}).`);
      return payload;
    },
    listCampaigns: async () => (await request('/api/campaigns')).campaigns.map(normalizeCampaign),
    createCampaign: async (campaign) => normalizeCampaign((await request('/api/campaigns', {
      method: 'POST', body: JSON.stringify(campaignPayload(campaign)),
    })).campaign),
    updateCampaign: async (id, campaign) => normalizeCampaign((await request(`/api/campaigns/${encodeURIComponent(id)}`, {
      method: 'PUT', body: JSON.stringify(campaignPayload(campaign)),
    })).campaign),
    deleteCampaign: (id) => request(`/api/campaigns/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    payloadForCampaign: campaignPayload,
  });
})();
