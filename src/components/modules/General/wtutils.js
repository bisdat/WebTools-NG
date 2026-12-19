/*
This file contains different functions and methods
that we use in our solution.
 */

//import storeStatus from '../../store';

//storeStatus

const log = require('electron-log');
console.log = log.log;
const { app, ipcRenderer } = require('electron');
const desktop = app ? {
    name: app.getName(), version: app.getVersion(), packaged: app.isPackaged,
    home: app.getPath('home'), documents: app.getPath('documents'),
    userData: app.getPath('userData'), resources: process.resourcesPath
} : ipcRenderer.sendSync('desktop-info');
// User Config
const Store = require('electron-store');
const wtconfig = new Store({ name: desktop.name });

const wtutils = new class WTUtils {

    constructor() {
        this.logFileName = this.AppName + '.log';
        this.plexTVApi = 'https://plex.tv/api/';
    }

    envVarLocal( envName ){
        // This will return the value of a line defined in /locales/.env.local
        const { readFileSync } = require('fs');
        if (!require('fs').existsSync(wtutils.Home + '/locales/.env.local')) return '';
        const data = readFileSync( wtutils.Home + '/locales/.env.local', 'utf8').split(/[\n\r]/);
        const matches = data.filter(s => s.includes(envName));
        const retval = matches.length ? matches[0].split('=').slice(1).join('=') : '';
        return retval;
    }

    get ConfigFileName(){
        var path = require('path');
        const configFileName = path.join( this.Home, this.AppName + '.json');
        return configFileName;
    }

    get ExportDirPresent(){
        log.info('[wtutils.js] (ExportDirPresent) Checking ExportPath')
        const ExportPath = wtconfig.get('General.ExportPath', 'N/A');
        if ( ExportPath == 'N/A' ){
            log.error('ExportPath not defined');
            return false;
        }
        const fs = require("fs");
        if (fs.existsSync(ExportPath)) {
            const path = require('path');
            const appExportDir = path.join(ExportPath, wtutils.AppName);
            if (!fs.existsSync(appExportDir))
            {
                log.debug('Export dir existed, but AppDir didnt')
                fs.mkdirSync(appExportDir, { recursive: true })
                if (fs.existsSync(appExportDir))
                {
                    return true;
                }
                else
                {
                    return false;
                }
            }
            else
            {
                return true;
            }
        }
        return false;


    }

    get RunningOS(){
        return process.platform;
    }

    get PMSHeader(){
        var headers = {
            "Accept": "application/json",
            "X-Plex-Client-Identifier": this.X_Plex_Client_Identifier,
            "X-Plex-Product": this.AppName,
            "X-Plex-Version": this.AppVersion,
            "X-Plex-Device": this.Platform,
            "Accept-Language": wtconfig.get('General.language')
        }
        return headers
    }

    get Platform() {
        let OS = undefined;
        if (this.isMac)
        {
            OS = 'Mac'
        }
        else if (this.isLinux)
        {
            OS = 'Linux'
        }
        else if (this.isWindows)
        {
            OS = 'Windows'
        }
        return OS
    }

    // Get X_Plex_Client_Identifier, or create one if not set
    get X_Plex_Client_Identifier() {
        let result = wtconfig.get('General.X_Plex_Client_Identifier' )
        if (result == undefined)
        {
            var uuid = require('uuid');
            result = uuid.v4();
            wtconfig.set('General.X_Plex_Client_Identifier', result)
            log.debug(`Setting X_Plex_Client_Identifier as ${result}`)
        }
        return result;
    }

    get isDev() {
        return !desktop.packaged;
    }

    get isMac() {
       return process.platform === 'darwin'
    }

    get isLinux() {
        return process.platform === 'linux'
    }

    get isWindows() {
        return process.platform === 'win32'
    }

    get Home() {
      return desktop.userData;
    }

    get UserHomeDir() {
        return desktop.home;
    }

    get UserDocFld() {
        return desktop.documents;
    }

    get AppName() {
        return desktop.name;
    }

    /*
    This function will return the revision number of the app,
    based on the current GitHub Branch commit hash */
    get Rev() {
        return require('../../../../public/version.json').rev;
    }

    get AppVersion() {
        return desktop.version + '.' + this.Rev;
    }

    get ShortAppVersion() {
        return desktop.version;
    }

    get LangFiles() {
        const langFiles = []
        var fs = require('fs');
        const localHome = wtutils.Home + '/locales'
        log.verbose(`LocalHome detected as: ${localHome}`)
        const items = fs.readdirSync(localHome)
        log.verbose(`Files count is: ${items.length}`)
        for (var i=0; i<items.length; i++) {
            log.verbose(`found translation file : ${items[i]}`);
            langFiles.push(items[i]);
        }
        log.verbose(`********* Done reading translations ***********`)
        return langFiles
    }

    get LogLinux() {
        return wtutils.Home + '/logs';
    }

    get LogWin() {
        return wtutils.Home + '\\logs';
    }

    get LogMac() {
        const logDir = wtutils.Home.replace('Application Support', 'Logs');
        log.info(`Log directory on Mac is detected as: ${logDir}`)
        return logDir;
    }

    /*
    This will move translation files in the app to userdata
    directory in a sub-folder named locales
    It will only do so if this has not been done before or
    this is a new version of our app
     */
    MoveToHome() {
        const localHome = desktop.packaged ? require('path').join(desktop.resources, 'webtools-locales') : require('path').resolve('public/locales');
        var last = wtconfig.get('General.transfilescopied', "0")
        if (!(last == wtutils.AppVersion))
        {
            log.debug('[wtutils.js] (MoveToHome) We need to copy translation strings over')
            var fs = require('fs');
            // Check if userdata/locales exists, and create if not
            var TargetDir = wtutils.Home + '/locales';
            if (!fs.existsSync(TargetDir)){
                log.debug('locales directory needs to be created');
                fs.mkdirSync(TargetDir, { recursive: true });
            }
            const items = fs.readdirSync(localHome)
            for (var i=0; i<items.length; i++) {
                var SourceFile = localHome + '/' + items[i];
                var TargetFile = TargetDir + '/' + items[i];
                log.debug('[wtutils.js] (MoveToHome) Copying ' + SourceFile + ' to ' + TargetFile);
                fs.copyFileSync(SourceFile, TargetFile);
            }
            wtconfig.set('General.transfilescopied', wtutils.AppVersion)
        }
    }

    async sleep(ms) {
        return new Promise((resolve) => {
          setTimeout(resolve, ms);
        });
    }

    hideMenu(menu)
    {
        let retVal = false;
        log.debug(`[wtutils.js] (hideMenu) Start menu check for ${menu}`);
        // If indeveloper mode, always return false
        if (this.isDev){
            log.debug('[wtutils.js] (hideMenu) We are running in dev mode, so turn on all menues');
            retVal = false;
        }
        else
        {
            retVal = wtconfig.get('Menu.' + menu, true);
        }
        log.debug(`[wtutils.js] (hideMenu) Menu returning ${retVal}`);
        return retVal
    }

    UpdateConfigFile() {
        // Update config file with defaults if missing
        log.verbose('[wtutils.js] (UpdateConfigFile) Updating config file');
        // Hide/Show Menu Set to false if enabled for all
        if ( wtconfig.get('Menu.download', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.download', false)
        }
        if ( wtconfig.get('Menu.pmsFindMedia', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.pmsFindMedia', false)
        }
        if ( wtconfig.get('Menu.plextv', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.plextv', false)
        }
        if ( wtconfig.get('Menu.pms', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.pms', false)
        }
        if ( wtconfig.get('Menu.pmsSettings', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.pmsSettings', false)
        }
        if ( wtconfig.get('Menu.pmsButler', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.pmsButler', false)
        }
        if ( wtconfig.get('Menu.pmsViewState', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.pmsViewState', false)
        }
        if ( wtconfig.get('Menu.et', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.et', false)
        }
        if ( wtconfig.get('Menu.etSettings', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.etSettings', false)
        }
        if ( wtconfig.get('Menu.etCustom', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.etCustom', false)
        }
        if ( wtconfig.get('Menu.Language', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.Language', false)
        }
        if ( wtconfig.get('Menu.Settings', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.Settings', false)
        }
        if ( wtconfig.get('Menu.About', 'N/A') == 'N/A' ){
            wtconfig.set('Menu.About', false)
        }
        // General section
        if ( wtconfig.get('General.username', 'N/A') == 'N/A' ){
            wtconfig.set('General.username', '')
        }
        if ( wtconfig.get('General.language', 'N/A') == 'N/A' ){
            wtconfig.set('General.language', 'en')
        }
        if ( wtconfig.get('General.rememberlastusername', 'N/A') == 'N/A' ){
            wtconfig.set('General.rememberlastusername', false)
        }
        if ( wtconfig.get('General.transfilescopied', 'N/A') == 'N/A' ){
            wtconfig.set('General.transfilescopied', '')
        }
        // Log settings
        if ( wtconfig.get('Log.maxSize', 'N/A') == 'N/A' ){
            wtconfig.set('Log.maxSize', '10485760')
        }
        if ( wtconfig.get('Log.fileLevel', 'N/A') == 'N/A' ){
            wtconfig.set('Log.fileLevel', 'info')
        }
        if ( wtconfig.get('Log.consoleLevel', 'N/A') == 'N/A' ){
            wtconfig.set('Log.consoleLevel', 'info')
        }
        // PMS Settings
        if ( wtconfig.get('PMS.TimeOut', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.TimeOut', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.8', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.8', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.4', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.4', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.1', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.1', 50)
        }
        if ( wtconfig.get('PMS.ContainerSize.13', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.13', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.2', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.2', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.10', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.10', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.9', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.9', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.15', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.15', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.1002', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.1002', 20)
        }
        if ( wtconfig.get('PMS.ContainerSize.3001', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.ContainerSize.3001', 20)
        }
        if ( wtconfig.get('PMS.FindMedia.Settings.Ext', 'N/A') == 'N/A' ){
            wtconfig.set('PMS.FindMedia.Settings.Ext', [
                "3g2","3gp","asf","asx","avc",
                "avi","avs","bivx","bup","divx",
                "dv","dvr-ms","evo","fli","flv",
                "m2t","m2ts","m2v","m4v","mkv",
                "mov","mp4","mpeg","mpg","mts",
                "nsv","nuv","ogm","ogv","tp",
                "pva","qt","rm","rmvb","sdp",
                "svq3","strm","ts","ty","vdr",
                "viv","vob","vp3","wmv","wpl",
                "wtv","xsp","xvid","webm"])
        }
        // ET Settings
        if ( wtconfig.get('ET.ChReturn', 'N/A') == 'N/A' ){
            wtconfig.set('ET.ChReturn', '<RETURN>')
        }
        if ( wtconfig.get('ET.ChNewLine', 'N/A') == 'N/A' ){
            wtconfig.set('ET.ChNewLine', '<NEWLINE>')
        }
        if ( wtconfig.get('ET.TextQualifierCSV', 'N/A') == 'N/A' ){
            wtconfig.set('ET.TextQualifierCSV', '"')
        }
        if ( wtconfig.get('ET.ArraySep', 'N/A') == 'N/A' ){
            wtconfig.set('ET.ArraySep', '-')
        }
        if ( wtconfig.get('ET.ColumnSep', 'N/A') == 'N/A' ){
            wtconfig.set('ET.ColumnSep', '|')
        }
        if ( wtconfig.get('ET.NotAvail', 'N/A') == 'N/A' ){
            wtconfig.set('ET.NotAvail', 'N/A')
        }
        // CustLevels sub keys
        if ( wtconfig.get('ET.CustomLevels.4.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.4.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.4.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.4.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.4.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.4.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.1.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.1.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.1.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.1.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.1.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.1.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.8.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.8.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.8.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.8.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.8.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.8.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.10.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.10.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.10.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.10.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.10.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.10.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.9.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.9.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.9.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.9.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.9.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.9.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.13.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.13.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.13.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.13.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.13.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.13.level', {})
        }
        // Playlists
        if ( wtconfig.get('ET.CustomLevels.2001.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2001.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2001.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2001.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2001.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2001.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2003.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2003.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2003.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2003.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2003.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2003.level', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2002.levels', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2002.levels', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2002.LevelCount', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2002.LevelCount', {})
        }
        if ( wtconfig.get('ET.CustomLevels.2002.level', 'N/A') == 'N/A' ){
            wtconfig.set('ET.CustomLevels.2002.level', {})
        }
        // rename cust levels
        if ( wtconfig.get('ET.CustomLevels.movie', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.1', wtconfig.get('ET.CustomLevels.movie', 'N/A'));
            wtconfig.delete('ET.CustomLevels.movie');
        }
        if ( wtconfig.get('ET.CustomLevels.show', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.2', wtconfig.get('ET.CustomLevels.show', 'N/A'));
            wtconfig.delete('ET.CustomLevels.show');
        }
        if ( wtconfig.get('ET.CustomLevels.episode', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.4', wtconfig.get('ET.CustomLevels.episode', 'N/A'));
            wtconfig.delete('ET.CustomLevels.episode');
        }
        if ( wtconfig.get('ET.CustomLevels.artist', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.8', wtconfig.get('ET.CustomLevels.artist', 'N/A'));
            wtconfig.delete('ET.CustomLevels.artist');
        }
        if ( wtconfig.get('ET.CustomLevels.artist', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.8', wtconfig.get('ET.CustomLevels.artist', 'N/A'));
            wtconfig.delete('ET.CustomLevels.artist');
        }
        if ( wtconfig.get('ET.CustomLevels.playlist-audio', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.2001', wtconfig.get('ET.CustomLevels.playlist-audio', 'N/A'));
            wtconfig.delete('ET.CustomLevels.playlist-audio');
        }
        if ( wtconfig.get('ET.CustomLevels.track', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.10', wtconfig.get('ET.CustomLevels.track', 'N/A'));
            wtconfig.delete('ET.CustomLevels.track');
        }
        if ( wtconfig.get('ET.CustomLevels.album', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.9', wtconfig.get('ET.CustomLevels.album', 'N/A'));
            wtconfig.delete('ET.CustomLevels.album');
        }
        if ( wtconfig.get('ET.CustomLevels.photo', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.13', wtconfig.get('ET.CustomLevels.photo', 'N/A'));
            wtconfig.delete('ET.CustomLevels.photo');
        }
        if ( wtconfig.get('ET.CustomLevels.playlist-photo', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.2003', wtconfig.get('ET.CustomLevels.playlist-photo', 'N/A'));
            wtconfig.delete('ET.CustomLevels.playlist-photo');
        }
        if ( wtconfig.get('ET.CustomLevels.playlist-video', 'N/A') != 'N/A' ){
            wtconfig.set('ET.CustomLevels.2002', wtconfig.get('ET.CustomLevels.playlist-video', 'N/A'));
            wtconfig.delete('ET.CustomLevels.playlist-video');
        }
        // All done, so stamp version number
        wtconfig.set('General.version', wtutils.AppVersion)
    }

    /* set name(value) {
      if (value.length < 4) {
        alert("Name is too short.");
        return;
      }
      this._name = value;
    } */
  }

const dialog = new class Dialog {
    constructor() {
    }

    AboutWindow(Title, OKLabel, CopyLabel, aboutInformation)
    {
        log.debug('Open AboutWindow Dialog')
        let options = {
            buttons: [OKLabel, CopyLabel],
            title: Title,
            message: 'WebTools-NG',
            detail: aboutInformation,
            type: 'info',
            noLink: true
        }
        let aboutWindow = ipcRenderer.invoke('message-box', options)
        return aboutWindow
    }

    ShowMsg(Title, OKLabel, MsgHeader, Msg, Type)
    {
        log.debug(`[wtutils.js] (ShowMsg) Open ShowMsg Dialog`);
        let options = {
            buttons: [OKLabel],
            title: MsgHeader,
            message: Title,
            detail: Msg,
            type: Type,
            noLink: true
        }
        let showMsgWindow = ipcRenderer.invoke('message-box', options)
        return showMsgWindow
    }

    OpenDirectory(Title, OKLabel)
    {
        log.debug('[wtutils.js] (OpenDirectory) - Start OpenDirectory Dialog')
        let options = {
            properties:["openDirectory"],
            buttonLabel : OKLabel,
            title: Title
        }
        let dirName = ipcRenderer.sendSync('native-dialog', 'showOpenDialogSync', options)
        log.debug('[wtutils.js] (OpenDirectory) - Returned directoryname is: ' + dirName)
        return dirName
    }

    SelectFile(Title, OKLabel, filter, defaultPath)
    {
        log.debug('Start SelectFile Dialog');
        let options = {
            properties:["openFile"],
            buttonLabel : OKLabel,
            title: Title,
            filters: filter,
            defaultPath: defaultPath
        }
        let fileName = ipcRenderer.sendSync('native-dialog', 'showOpenDialogSync', options);
        log.debug('Returned filename is: ' + fileName)
        return fileName
    }

    SaveFile(title, defaultPath, OKLabel) {
        log.debug('Start SaveFile Dialog')
        let options = {
            //Placeholder 1 (Not on Linux)
            title: title,
            //Placeholder 2
            defaultPath : defaultPath,
            //Placeholder 4
            buttonLabel : OKLabel,
            //Placeholder 3
            filters :[
                {name: 'ExportTools', extensions: ['xlsx', 'csv']},
                {name: 'All Files', extensions: ['*']}
            ]
            }
        let filename = ipcRenderer.sendSync('native-dialog', 'showSaveDialogSync', options)
        log.debug('Returned filename is: ' + filename)
        return filename
    }

    ShowMsgBox(message, type, title, buttons){
        let options = {
            message: message,
            type: type,
            title: title,
            buttons: buttons
        }
        return ipcRenderer.sendSync('native-dialog', 'showMessageBoxSync', options);
    }
}

const {api, repo, selectUpdate} = require('./releases');
const github = {
    async ChangeLog() {
        try {
            const url = 'https://raw.githubusercontent.com/' + repo + '/master/CHANGELOG.md';
            const {data} = await require('axios').get(url, {timeout: 5000});
            const section = data.split(/^## V/im).slice(1).find(text =>
                text.split(/\s/)[0] === wtutils.ShortAppVersion);
            if (!section) return [];
            return ('V' + section.trim()).replace(/\([^)]*\)/g, '')
                .replaceAll('* [', '').replaceAll(']', '').split('\n');
        } catch {
            log.warn('Fork release notes unavailable');
            return [];
        }
    },

    async Releases() {
        try {
            const {data} = await require('axios').get(api, {timeout: 5000, maxRedirects: 0});
            return selectUpdate(data, wtutils.ShortAppVersion,
                wtconfig.get('Update.Beta', false), wtconfig.get('Update.SkipVer', ''));
        } catch {
            log.warn('Fork release check unavailable');
            return null;
        }
    }
};

export {wtutils, wtconfig, dialog, github};
