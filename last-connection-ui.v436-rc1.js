(() => {
  'use strict';

  const game = lastConnection;
  const {time,money,number,info} = dispatchView;
  const goals = game.targets;
  const minutes = value => value.toFixed(1)+' min';

  function choice(state,flight,i,kind) {
    const checked = state.choices[i] === kind;
    const row = game.outcome(flight,kind);
    const description = !row ? 'The second group arrives after the '+time(flight.latest)+' UTC closing window.' :
      kind==='rebook' ? row.rebooked+' on partner flight at '+time(flight.partnerDep)+' · '+row.overnight+' overnight' :
      'Departs '+time(row.dep)+' · '+row.kept+' connections kept · '+row.overnight+' overnight';
    return '<label class="option'+(checked?' selected':'')+(!row?' unavailable':'')+'">'+
      '<input type="radio" name="flight-'+i+'" id="choice-'+i+'-'+kind+'" value="'+kind+'" data-flight="'+i+'"'+
      (checked?' checked':'')+(!row?' disabled':'')+'>'+
      '<span><strong>'+game.titles[kind]+'</strong><small>'+description+'</small></span>'+
      (row?'<b>'+money(row.cost)+'</b>':'')+'</label>';
  }

  function flightCard(state,flight,i) {
    return '<fieldset class="panel flight"><legend>'+flight.id+' <span>'+flight.route+'</span></legend>'+
      '<div class="flight-info"><strong>'+time(flight.scheduled)+' UTC</strong><span>'+flight.local+' local passengers</span>'+
      '<span>'+flight.early+' first group · '+flight.late+' second group</span></div>'+
      '<p class="situation">Latest departure '+time(flight.latest)+' UTC.</p>'+
      '<div class="options">'+Object.keys(game.titles).map(kind=>choice(state,flight,i,kind)).join('')+'</div></fieldset>';
  }

  function planning(state,report) {
    const inbound=game.inbound;
    const ready=game.isComplete(state);
    return '<section class="intro"><div><h1 id="stage-title" tabindex="-1">The Last Connection</h1>'+
      '<p>Late inbound '+inbound.flight+' · '+inbound.route+' lands at '+time(inbound.arrival)+' UTC. '+
      'Connecting passengers reach the gates in two groups, at '+time(inbound.early)+' and '+time(inbound.late)+' UTC. '+
      'Without a seat tonight, they fly tomorrow.</p></div>'+
      '<div class="objectives"><h2>Dispatch targets</h2><span>Keep '+goals.kept+' booked connections</span>'+
      '<span>Local delay up to '+goals.delay+' min on average</span><span>At most '+goals.overnight+' overnight</span>'+
      '<span>Spend up to '+money(goals.cost)+'</span></div></section>'+
      '<div class="flights">'+game.departures.map((flight,i)=>flightCard(state,flight,i)).join('')+'</div>'+
      '<section class="panel plan-summary" aria-label="Plan summary"><div class="summary-metrics connection-metrics" aria-live="polite">'+
      number('Connections kept',report.total.kept)+number('Overnight',report.total.overnight)+
      number('Local delay',minutes(report.averageDelay))+number('Recovery cost',money(report.total.cost))+'</div>'+
      '<div class="plan-action"><button class="primary" type="button" data-action="run"'+(ready?'':' disabled')+'>Run dispatch</button>'+
      (ready?'':'<small>Choose a plan for both flights.</small>')+'</div></section>';
  }

  function resultCard(flight,row) {
    return '<article class="panel result-flight"><h2>'+flight.id+' <span>'+flight.route+'</span></h2><p>'+game.titles[row.choice]+'</p>'+
      '<dl>'+info('Departure',time(row.dep)+' UTC · +'+row.delay+' min')+info('Booked connections kept',row.kept)+
      info('Partner seats tonight',row.rebooked)+info('Overnight rebooking',row.overnight)+info('Recovery cost',money(row.cost))+
      '</dl></article>';
  }

  function results({rows,total,averageDelay,goals:met}) {
    const count=Object.values(met).filter(Boolean).length;
    const score=(key,label,value,target)=>number(label,value,target+' · '+(met[key]?'Met':'Missed'),met[key]?'met':'missed');
    return '<section class="intro"><div><p class="result-label">The Last Connection</p><h1 id="stage-title" tabindex="-1">Dispatch results</h1>'+
      '<p>'+count+' of 4 targets met · '+total.rebooked+' rebooked on partner flights tonight</p></div>'+
      '<button class="primary" type="button" data-action="replay">Replay The Last Connection</button></section>'+
      '<section class="summary-metrics panel results-metrics" aria-label="Performance">'+
      score('kept','Booked connections kept',total.kept,'Target '+goals.kept)+
      score('delay','Average local delay',minutes(averageDelay),'Limit '+goals.delay+' min')+
      score('overnight','Overnight rebooking',total.overnight,'Limit '+goals.overnight)+
      score('cost','Recovery cost',money(total.cost),'Budget '+money(goals.cost))+'</section>'+
      '<div class="flights">'+game.departures.map((flight,i)=>resultCard(flight,rows[i])).join('')+'</div>';
  }

  mountDispatchScenario({game,channel:'offblocks.last-connection',planning,results});
})();
