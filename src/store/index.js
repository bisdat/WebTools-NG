import Vue from 'vue';
import Vuex from 'vuex';

import plextv from './modules/plextv';
import poeditor from './modules/poeditor';
import et from './modules/et';
import language from './modules/language';
import pms from './modules/pms';
import status from './modules/status';
import time from './modules/time';
import downloadQueue from './modules/downloadQueue';


Vue.use(Vuex);

// Retire the legacy unencrypted Vuex cache.
window.sessionStorage.removeItem('vuex');

export default new Vuex.Store({
  state: {
  },
  mutations: {},
  getters: {
  },
  actions: {},
  modules: {
    plextv,
    poeditor,
    et,
    language,
    pms,
    status,
    time,
    downloadQueue
  },

})
