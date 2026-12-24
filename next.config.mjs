export default {distDir:process.env.ABKAR_TEST==="1"?".next-phase2-video":process.env.NODE_ENV==="development"?".next-phase2-dev":".next-phase2-build",serverExternalPackages:['@electric-sql/pglite','postgres'],devIndicators:false}




