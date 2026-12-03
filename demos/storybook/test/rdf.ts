import * as chai from 'chai'
import rdfMatchers from 'mocha-chai-rdf/matchers.js'

chai.use(rdfMatchers)

export const expectRdf = chai.expect
