import fixture from './http-cardinality-fixture.json' with {type:'json'};
export const cases=fixture.cases,populations=fixture.populations,middleware=fixture.middleware;
export const labels={known:'已知固定路由',dynamic:'已知参数化路由','wrong-method':'已知路径，错误方法','full-priority':'FULL 优先于 PARTIAL',unhandled:'未知路径','method-unrecognized':'不在方法白名单',included:'include router 前缀',pathless:'匹配route无模板'};
export const populationNames={'unknown-path':'未知路径标签','dynamic-route':'已知参数化路由','unrecognized-method':'非标准方法标签'};
