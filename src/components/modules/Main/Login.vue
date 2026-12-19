<template>
<b-container id="login-container" class="vw-100 vh-100" v-on:keyup.enter="onEnter">
  <b-row class="row justify-content-center align-items-center">
    <b-col id="login-column" col md="6">
      <b-col id="login-box" col md="12">
        <div>
          <b-tabs v-model="tab" content-class="mt-3">
            <b-tab v-bind:title=this.titleUser active>
              <b-alert id=User show variant="info" class="rounded-0">
                <b-row>
                  <b-col cols="2 mx-auto text-center ">
                    <b-icon class="h1 mb-0" icon="exclamation-circle-fill" variant="info"></b-icon>
                  </b-col>
                  <b-col cols="10">
                    {{ $t("Common.Login.SignIn") }} <br> {{ $t("Common.Login.UseCred") }} <br> {{ $t("Common.Login.Note") }}
                  </b-col>
                </b-row>
              </b-alert>
              <b-form-group
                id="fieldset-1"
                :description="$t('Common.Login.UsernamePrompt')"
                :label="$t('Common.Login.Username')"
                label-for="input-1">
                  <b-form-input id="input-1" v-model="input.username" trim></b-form-input>
              </b-form-group>
              <b-form-group
                id="fieldset-2"
                :description="$t('Common.Login.PasswordPrompt')"
                :label="$t('Common.Login.Password')"
                label-for="input-2">
                  <b-form-input type="password" id="input-2" v-model="input.password" trim></b-form-input>
              </b-form-group>
              <b-form-group
                id="fieldset-3"
                :description="$t('Common.Login.twoFAPrompt')"
                :label="$t('Common.Login.twoFA')"
                label-for="input-1">
                  <b-form-input id="input-3" v-model="input.twoFA" trim></b-form-input>
              </b-form-group>
            </b-tab>
            <b-tab v-bind:title=this.titleToken>
              <b-alert id="alert" show variant="info" class="rounded-0">
                <b-row>
                  <b-col cols="2 mx-auto text-center ">
                    <b-icon class="h1 mb-0" icon="exclamation-circle-fill" variant="info"></b-icon>
                  </b-col>
                  <b-col cols="10">
                    {{ $t("Common.Login.UseToken") }}
                  </b-col>
                </b-row>
              </b-alert>
              <b-form-group
                id="token-group"
                :description="$t('Common.Login.TokenPrompt')"
                :label="$t('Common.Login.Token')"
                label-for="token-1">
                  <b-form-input type="password" id="token-1" v-model="input.token" trim></b-form-input>
              </b-form-group>
            </b-tab>
          </b-tabs>
        </div>
        <b-form-checkbox v-model="remember" :disabled="busy" class="mb-2">Keep me signed in on this computer</b-form-checkbox>
        <b-alert :show="Boolean(message)" variant="warning">{{ message }}</b-alert>
        <b-button v-if="retry" :disabled="busy" @click="restore">Retry saved sign-in</b-button>
        <b-button :disabled="busy" type="submit"  variant="primary" v-on:click="plexLogin()">{{ $t('Common.Login.LoginBtn') }}</b-button>
      </b-col>
    </b-col>
  </b-row>
</b-container>

</template>



<script>
const {ipcRenderer} = require('electron');
export default {
  name: 'Login',
  data() {
    return {
      titleUser: this.$t('Common.Login.TitleUsr'),
      titleToken: this.$t('Common.Login.TitleToken'),
      tab: 0, remember: true, busy: false, message: '', retry: false,
      input: {username: '', password: '', twoFA: '', token: ''}
    };
  },
  created() { this.restore(); },
  methods: {
    onEnter() { this.plexLogin(); },
    async restore() {
      if (this.busy) return;
      this.busy = true;
      this.message = 'Checking saved sign-in…';
      try {
        const token = await ipcRenderer.invoke('plex-session-read');
        this.message = token ? await this.$store.dispatch('loginToPlex', {token, remember:true, restore:true}) : '';
        this.retry = Boolean(this.message && !this.message.includes('expired'));
      } catch {
        this.message = 'Cannot access saved sign-in. Check the desktop keyring.';
        this.retry = true;
      } finally { this.busy = false; }
    },
    async plexLogin() {
      if (this.busy) return;
      this.busy = true;
      try {
        const credentials = this.tab ? {token: this.input.token} : {...this.input, token:''};
        if (this.tab && !credentials.token) { this.message = 'Enter your Plex token.'; return; }
        this.message = await this.$store.dispatch('loginToPlex', {...credentials, remember:this.remember});
      } catch {
        this.message = 'Sign-in failed. Check your desktop keyring and retry.';
      } finally { this.busy = false; }
    }
  }
}
</script>


<!-- Add "scoped" attribute to limit CSS to this component only -->
<style scoped>

#alert{
  margin-top: 2%;
}

#login-box {
  border: 1px solid #9C9C9C;
  background-color: #EAEAEA;
  padding: 15px;
}

#login-column{
  margin: 0;
  position: absolute;
  top: 50%;
  -ms-transform: translateY(-50%);
  transform: translateY(-50%);
}

</style>
