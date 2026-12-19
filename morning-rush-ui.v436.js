(() => {
  'use strict';

  const game = morningRush;
  const {time,money,number,info} = dispatchView;

  function choice(state,flight,i,kind) {
    const checked = state.choices[i] === kind;
    const held = kind === 'spare' && state.choices.some((value,index) => index!==i && value==='spare');
    const option = game.outcome(flight,kind);
    const caption = kind === 'cancel' ? 'No departure' : 'Departs '+time(option.dep)+' · +'+option.delay+' min';
    return '<label class="option'+(checked?' selected':'')+(held?' unavailable':'')+'">'+
      '<input type="radio" name="flight-'+i+'" id="choice-'+i+'-'+kind+'" value="'+kind+
      '" data-flight="'+i+'"'+(checked?' checked':'')+(held?' disabled':'')+'>'+
      '<span><strong>'+game.titles[kind]+'</strong><small>'+(held?'Spare reserved for the other flight':caption)+
      '</small><small>'+option.carried+' carried · '+option.connections+' connections kept</small></span>'+
      '<b>'+money(option.cost)+'</b></label>';
  }

  function flightCard(state,flight,i) {
    return '<fieldset class="panel flight"><legend>'+flight.id+' <span>'+flight.route+'</span></legend>'+
      '<div class="flight-info"><strong>'+time(flight.scheduled)+' UTC</strong><span>'+flight.booked+' booked</span>'+
      '<span>'+flight.connections+' connections · depart by '+time(flight.connectionCutoff)+'</span></div>'+
      '<p class="situation">'+flight.situation+'</p>'+
      '<div class="options">'+Object.keys(game.titles).map(kind => choice(state,flight,i,kind)).join('')+'</div></fieldset>';
  }

  function planning(state,report) {
    const ready = game.isComplete(state);
    return '<section class="intro"><div><h1 id="stage-title" tabindex="-1">The Morning Rush</h1>'+
      '<p>Two Kingston departures need cover and one 132-seat spare is ready. Connecting travellers get priority when seats are limited.</p></div>'+
      '<div class="objectives"><h2>Dispatch targets</h2>'+
      '<span>Carry '+game.targets.carried+' passengers</span><span>Keep '+game.targets.connections+
      ' connections</span><span>Spend up to '+money(game.budget)+'</span></div></section>'+
      '<div class="flights">'+game.departures.map((flight,i)=>flightCard(state,flight,i)).join('')+'</div>'+
      '<section class="panel plan-summary" aria-label="Plan summary"><div class="summary-metrics" aria-live="polite">'+
      number('Passengers planned',report.total.carried)+number('Connections planned',report.total.connections)+
      number('Recovery cost',money(report.total.cost),report.total.cost>game.budget?'Over target budget':'')+'</div>'+
      '<div class="plan-action"><button class="primary" type="button" data-action="run"'+(ready?'':' disabled')+'>Run dispatch</button>'+
      (ready?'':'<small>Choose a plan for both flights.</small>')+'</div></section>';
  }

  function resultCard(flight,row) {
    return '<article class="panel result-flight"><h2>'+flight.id+' <span>'+flight.route+'</span></h2><p>'+game.titles[row.choice]+'</p>'+
      '<dl>'+info('Departure',row.dep===null?'Cancelled':time(row.dep)+' UTC · +'+row.delay+' min')+
      info('Passengers carried',row.carried+' / '+flight.booked)+info('Connections kept',row.connections+' / '+flight.connections)+
      info('Recovery cost',money(row.cost))+'</dl></article>';
  }

  function results(report) {
    const {rows,total,goals,averageDelay} = report;
    const count = Object.values(goals).filter(Boolean).length;
    const met = key => goals[key] ? 'met' : 'missed';
    const target = (key,label) => label+' · '+(goals[key]?'Met':'Missed');
    return '<section class="intro"><div><p class="result-label">The Morning Rush</p><h1 id="stage-title" tabindex="-1">Dispatch results</h1>'+
      '<p>'+count+' of 3 targets met · '+total.disrupted+' passengers left behind · '+total.missed+' missed connections</p></div>'+
      '<button class="primary" type="button" data-action="replay">Replay The Morning Rush</button></section>'+
      '<section class="summary-metrics panel results-metrics" aria-label="Performance">'+
      number('Passengers carried',total.carried,target('carried','Target '+game.targets.carried),met('carried'))+
      number('Connections kept',total.connections,target('connections','Target '+game.targets.connections),met('connections'))+
      number('Recovery cost',money(total.cost),target('cost','Budget '+money(game.budget)),met('cost'))+
      number('Average departure delay',averageDelay===null?'—':averageDelay+' min','Among passengers carried')+'</section>'+
      '<div class="flights">'+game.departures.map((flight,i) => resultCard(flight,rows[i])).join('')+'</div>';
  }

  mountDispatchScenario({game,channel:'offblocks.morning-rush',planning,results});
})();
