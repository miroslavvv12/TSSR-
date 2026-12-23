/* Les fichiers test_*.js demandent leurs moteurs avec « require » : on leur donne ceux qui sont déjà chargés. « o » reçoit les lignes affichées. */
const S0=Object.assign(Object.create(CiscoSim),{LABS:CiscoLabs.LABS,Labs:CiscoLabs});
const global={},__dirname='',module={},process={argv:[],exit(){},set exitCode(v){}},console={log:(...a)=>o.push(a.join(' '))};
const require=f=>f==='path'?{join:(...a)=>a.join('/')}:/cisco_sim/.test(f)?S0:/vmlabs/.test(f)?__T('({VMLABS,VM_ERR})'):{};
