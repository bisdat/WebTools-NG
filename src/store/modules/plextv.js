import axios from 'axios';
import {wtutils, dialog} from '../../components/modules/General/wtutils'
import i18n from '../../i18n';

const log = require('electron-log');

const state = {
  plexServers: [],
  selectedServer: 'none',
  selectedServerAddress: '',
  selectedServerAddressUpdateInProgress: false,
  selectedServerToken: '',
  authenticated: false,
  authToken: '',
  avatar: '',
  plexname: '',
  users: {},
  MeId: '',
  dwnsrv: false
};

const mutations = {
  UPDATE_PLEX_SELECTED_SERVER_STATUS(state, payload) {
    state.selectedServerAddressUpdateInProgress = payload;
  },
  UPDATE_PLEX_SERVERS(state, payload) {
    state.plexServers = payload;
  },
  UPDATE_SELECTED_SERVER(state, value) {
      state.selectedServer = value;
      state.selectedServerToken = value.accessToken;
  },
  UPDATE_SELECTED_SERVER_ADDRESS(state, value) {
    state.selectedServerAddress = value;
  },
  UPDATE_AUTHENTICATED(state, value){
    state.authenticated = value;
  },
  UPDATE_AUTHTOKEN(state, value){
    state.authToken = value;
  },
  UPDATE_AVATAR(state, value){
    state.avatar = value;
  },
  UPDATE_PLEXNAME(state, value){
    state.plexname = value;
  },
  UPDATE_MeId(state, value){
    state.MeId = value;
  },
  UPDATE_USERS(state, value){
    state.users = value;
  },
  UPDATE_VALID_DWNSRV(state, payload) {
    state.dwnsrv = payload;
  },
  UPDATE_Features(state, value){
    state.features = value;
  }
};

const actions = {
  async fetchUsers( { commit, getters }){
    log.debug('Getting users from plex.tv');
    let header = wtutils.PMSHeader;
    header['X-Plex-Token'] = getters.getAuthToken;
    await axios({
      method: 'get',
      url: `${wtutils.plexTVApi}v2/friends`,
      headers: header
    })
      .then((response) => {
        const ptvusers = {};
        log.debug('Response from fetchUsers recieved');
        response.data.forEach((req) => {
          ptvusers[req.id] = req;
        })
        commit('UPDATE_USERS', ptvusers);
        log.verbose('Users added to store')
      })
      .catch(function (error) {
        if (error.response) {
            log.error('fetchUsers: ' + error.response.data);
            alert(error.response.data.errors[0].code + " " + error.response.data.errors[0].message);
        } else if (error.request) {
            log.error('fetchUsers: ' + error.request);
        } else {
            log.error('fetchUsers: ' + error.message);
      }
    });
  },
  async loginToPlex({ commit }, payload) {
    const headers = wtutils.PMSHeader;
    const options = {headers, timeout: 15000, maxRedirects: 0};
    let user;
    try {
      if (payload.token) {
        headers['X-Plex-Token'] = payload.token;
        user = (await axios.get(wtutils.plexTVApi + 'v2/user', options)).data;
      } else {
        const data = {login: payload.username, password: payload.password};
        if (payload.twoFA) data.verificationCode = payload.twoFA;
        user = (await axios.post(wtutils.plexTVApi + 'v2/users/signin', data, options)).data;
      }
    } catch (error) {
      const status = error.response?.status;
      const code = error.response?.data?.errors?.[0]?.code;
      if (payload.restore && status === 401) {
        await require('electron').ipcRenderer.invoke('plex-session-clear');
        return 'Saved session expired. Please sign in again.';
      }
      if (payload.restore) return 'Could not verify your saved sign-in. Retry or sign in manually.';
      if (Number(code) === 1029) return 'Enter your two-factor authentication code.';
      return status ? 'Plex declined sign-in (' + status + '). Check your details.' : 'Could not connect to Plex.';
    }
    const token = user?.authToken || payload.token;
    if (!user?.id || !token) return 'Unexpected response from Plex.';
    const {ipcRenderer} = require('electron');
    if (!payload.restore || token !== payload.token) {
      try {
        if (payload.remember) await ipcRenderer.invoke('plex-session-save', token);
        else await ipcRenderer.invoke('plex-session-clear');
      } catch {
        await ipcRenderer.invoke('plex-session-clear');
        dialog.ShowMsg('WebTools-NG','OK','Session only','Desktop keyring unavailable. Sign-in will not be saved.', 'warning');
      }
    }
    commit('UPDATE_AUTHTOKEN', token);
    commit('UPDATE_AUTHENTICATED', true);
    commit('UPDATE_AVATAR', user.thumb);
    commit('UPDATE_PLEXNAME', user.username);
    commit('UPDATE_MeId', user.id);
    commit('UPDATE_Features', user.subscription?.features || []);
    await require('../../router').default.replace({name: 'home'});
    return '';
  },
  updatingServerAddress({ commit}, status){
    commit('UPDATE_PLEX_SELECTED_SERVER_STATUS', status)
  }
};

const getters = {
    getPlexServers: state => state.plexServers,
    getAuthToken: state => state.authToken,
    getAvatar: state => state.avatar,
    getPlexName: state => state.plexname,
    getMeId: state => state.MeId,
    getSelectedServer: state => state.selectedServer,
    getSelectedServerAddress: state => state.selectedServerAddress,
    getSelectedServerAddressUpdateInProgress: state => state.selectedServerAddressUpdateInProgress,
    getSelectedServerToken: state => state.selectedServerToken,
    getUsers: state => state.users,
    getValidSrvDone: state => state.dwnsrv,
    getFeatures: state => state.features
};

const serverModule = {
  state,
  mutations,
  actions,
  getters
}

export default serverModule;