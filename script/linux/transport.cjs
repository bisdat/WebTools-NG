// Use Node TLS for requests from the local file-based renderer.
const axios = require('axios')
axios.defaults.adapter = axios.getAdapter('http')
