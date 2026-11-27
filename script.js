const STORAGE_KEY = "spendwise_transactions_v1";
const BUDGET_KEY = "spendwise_monthly_budget_v1";
const COLORS = ["#16a879", "#7667df", "#f2a65a", "#e36d76", "#4c9bd6", "#9aaf55", "#bd79c8", "#6e829d", "#d48d52", "#9aa5b5"];
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY) || 0);
let chart = null;
const $ = id => document.getElementById(id);
const money = amount => new Intl.NumberFormat("en-KE", {style:"currency", currency:"KES", maximumFractionDigits:2}).format(amount);
const today = new Date();
$("currentDate").textContent = today.toLocaleDateString("en-KE", {weekday:"short", day:"numeric", month:"short", year:"numeric"});
$("date").value = today.toISOString().slice(0,10);

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); localStorage.setItem(BUDGET_KEY, String(monthlyBudget)); }
function thisMonth(item){const d=new Date(item.date+"T00:00:00");return d.getMonth()===today.getMonth()&&d.getFullYear()===today.getFullYear();}
function render(){
  const income=transactions.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const expenses=transactions.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  $("balanceValue").textContent=money(income-expenses); $("incomeValue").textContent=money(income); $("expenseValue").textContent=money(expenses); $("budgetValue").textContent=money(monthlyBudget);
  const monthExpenses=transactions.filter(t=>t.type==="expense"&&thisMonth(t)).reduce((s,t)=>s+t.amount,0);
  $("budgetSpent").textContent=money(monthExpenses); $("budgetLimit").textContent="of "+money(monthlyBudget);
  const pct=monthlyBudget?Math.min(100,monthExpenses/monthlyBudget*100):0;
  $("budgetProgress").style.width=pct+"%"; $("budgetProgress").style.background=pct>=100?"#e36d76":"#16a879";
  $("budgetPercent").textContent=Math.round(pct)+"% used";
  $("budgetRemaining").textContent=monthlyBudget?money(Math.max(0,monthlyBudget-monthExpenses))+" left":"Set a limit";
  $("budgetStatus").textContent=monthlyBudget?(pct>100?"Budget exceeded":Math.round(pct)+"% of budget used"):"Set a budget to get started";
  renderTransactions(); renderChart();
}
function renderTransactions(){
  const rows=$("transactionRows"); rows.innerHTML="";
  const sorted=[...transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);
  $("emptyState").style.display=sorted.length?"none":"block";
  $("transactionRows").parentElement.style.display=sorted.length?"table":"none";
  sorted.slice(0,6).forEach(t=>{
    const tr=document.createElement("tr");
    const sign=t.type==="income"?"+":"−";
    tr.innerHTML=`<td class="description-cell"></td><td><span class="category-chip"></span></td><td>${new Date(t.date+"T00:00:00").toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric"})}</td><td><span class="type-chip ${t.type==="income"?"type-income":"type-expense"}">${t.type==="income"?"Income":"Expense"}</span></td><td class="amount-cell amount-col">${sign} ${money(t.amount)}</td><td><button class="delete-button" aria-label="Delete transaction">×</button></td>`;
    tr.children[0].textContent=t.description; tr.children[1].firstChild.textContent=t.category;
    tr.querySelector(".delete-button").addEventListener("click",()=>{transactions=transactions.filter(x=>x.id!==t.id);save();render();toast("Transaction deleted.");});
    rows.appendChild(tr);
  });
}
function renderChart(){
  const totals={}; transactions.filter(t=>t.type==="expense").forEach(t=>totals[t.category]=(totals[t.category]||0)+t.amount);
  const labels=Object.keys(totals), values=Object.values(totals);
  $("chartEmpty").style.display=labels.length?"none":"flex";
  if(chart) chart.destroy();
  if(!labels.length){$("chartLegend").innerHTML="";return;}
  chart=new Chart($("expenseChart"),{type:"doughnut",data:{labels,datasets:[{data:values,backgroundColor:labels.map((_,i)=>COLORS[i%COLORS.length]),borderWidth:0,hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,cutout:"69%",plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>" "+ctx.label+": "+money(ctx.raw)}}}}});
  $("chartLegend").innerHTML=labels.map((label,i)=>`<span class="legend-item"><i class="legend-dot" style="background:${COLORS[i%COLORS.length]}"></i>${label}</span>`).join("");
}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400);}
function openDialog(id){$(id).showModal();}
$("openExpense").addEventListener("click",()=>openDialog("transactionDialog"));
$("emptyAdd").addEventListener("click",()=>openDialog("transactionDialog"));
$("setBudget").addEventListener("click",()=>{$("budgetInput").value=monthlyBudget||"";openDialog("budgetDialog");});
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>$(btn.dataset.close).close()));
$("transactionForm").addEventListener("submit",e=>{
  e.preventDefault(); const amount=Number($("amount").value);
  if(!Number.isFinite(amount)||amount<=0){toast("Enter an amount greater than zero.");return;}
  transactions.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),description:$("description").value.trim(),amount,type:$("type").value,category:$("category").value,date:$("date").value,createdAt:Date.now()});
  save();render();$("transactionForm").reset();$("date").value=today.toISOString().slice(0,10);$("transactionDialog").close();toast("Transaction saved successfully.");
});
$("budgetForm").addEventListener("submit",e=>{e.preventDefault();const value=Number($("budgetInput").value);if(value<=0){toast("Enter a budget greater than zero.");return;}monthlyBudget=value;save();render();$("budgetDialog").close();toast("Monthly budget updated.");});
$("viewAll").addEventListener("click",()=>{toast(transactions.length?`You have ${transactions.length} transaction(s) recorded.`:"No transactions to display yet.");});
$("menuButton").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",()=>{$("sidebar").classList.remove("open");document.querySelectorAll(".nav-link").forEach(a=>a.classList.remove("active"));link.classList.add("active");}));
render();
