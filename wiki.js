let recipes = [];
let recipeOrder = [];
let listReady = false;
let currentPage = "home";
let previousPage = "home";
let previousButton = null;
let randomIndex = -1;

function byId(id) {
  return document.getElementById(id);
}

function showPage(id) {
  if (id == currentPage) return;
  byId(currentPage).hidden = true;
  byId(id).hidden = false;
  currentPage = id;

  // 전체 목록은 처음 열 때 한 번 만든다.
  if (id == "list" && !listReady) {
    findByName();
    listReady = true;
  }

  for (let button of document.querySelectorAll("nav button")) {
    button.className = "";
    button.removeAttribute("aria-current");
  }
  let menu = byId("nav-" + id);
  if (menu) {
    menu.className = "active";
    menu.setAttribute("aria-current", "page");
  }
  window.scrollTo(0, 0);
  byId(id).querySelector("h1").focus();
}

function mealTime(recipe) {
  let text = "1인분";
  if (recipe.minutes) text += " · " + recipe.minutes + "분";
  return text;
}

function setPhoto(image, recipe, alt) {
  image.alt = alt;
  image.hidden = !recipe.photo;
  image.onerror = function () { image.hidden = true; };
  if (recipe.photo) {
    image.src = "./img/" + encodeURIComponent(recipe.photo);
  } else {
    image.removeAttribute("src");
  }
}

function addText(parent, tag, value) {
  let item = document.createElement(tag);
  item.textContent = value;
  parent.appendChild(item);
  return item;
}

// 첫 화면, 전체 목록, 검색 결과에서 같은 요리 카드를 사용한다.
function addCard(container, index) {
  let recipe = recipes[index];
  let card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.onclick = function () { showRecipe(index); };
  let photo = document.createElement("img");
  if (container.id != "home-cards") photo.loading = "lazy";
  setPhoto(photo, recipe, "");
  card.appendChild(photo);
  addText(card, "strong", recipe.name);
  addText(card, "span", mealTime(recipe)).className = "meta";
  container.appendChild(card);
}

function startWiki() {
  let names = [];
  for (let i = 0; i < recipes.length; i++) {
    recipeOrder.push(i);
    if (i > 0 && i <= 3) addCard(byId("home-cards"), i);
    for (let name of recipes[i].ingredients) {
      if (names.indexOf(name) == -1) names.push(name);
    }
  }
  recipeOrder.sort(function (a, b) {
    return recipes[a].name.localeCompare(recipes[b].name, "ko");
  });
  names.sort();
  for (let name of names) {
    let label = document.createElement("label");
    label.className = "choice";
    let box = document.createElement("input");
    box.type = "checkbox";
    box.value = name;
    label.appendChild(box);
    addText(label, "span", name);
    byId("choices").appendChild(label);
  }

  setPhoto(byId("cover-photo"), recipes[0], "");
  byId("cover-name").textContent = recipes[0].name;
  byId("cover-time").textContent = mealTime(recipes[0]) + " →";
  byId("cover").hidden = false;
  byId("home-recipes").hidden = recipes.length == 1;
  byId("load-status").hidden = true;
  for (let button of document.querySelectorAll("[data-needs-recipes]")) {
    button.disabled = false;
  }
  filterIngredients();
}

function searchText(text) {
  return text.trim().split(" ").join("").toLowerCase();
}

function findByName() {
  let query = searchText(byId("recipe-query").value);
  let results = byId("all-cards");
  results.textContent = "";
  for (let index of recipeOrder) {
    if (searchText(recipes[index].name).indexOf(query) != -1) {
      addCard(results, index);
    }
  }

  let count = results.children.length;
  byId("list-count").textContent = count ? "총 " + count + "가지 요리" : "일치하는 레시피가 없어요.";
}

function initials(text) {
  let letters = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  let result = "";
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i) - 44032; // 한글 음절은 '가'부터 초성마다 588자씩 이어진다.
    if (code >= 0 && code < 11172) {
      result += letters[Math.floor(code / 588)];
    } else {
      result += text[i];
    }
  }
  return result;
}

function filterIngredients() {
  let query = searchText(byId("ingredient-query").value);
  let matches = 0;
  for (let label of byId("choices").children) {
    let box = label.firstElementChild;
    let name = searchText(box.value);
    let matchesQuery = name.indexOf(query) != -1 || initials(name).indexOf(query) == 0;
    label.hidden = !matchesQuery && !box.checked;
    if (matchesQuery) matches++;
  }
  byId("ingredient-empty").hidden = matches > 0;
}

function updateSelectedIngredients() {
  let count = document.querySelectorAll("#choices input:checked").length;
  byId("selected-count").textContent = "선택한 재료 " + count + "개";
  byId("clear-ingredients").disabled = count == 0;
  filterIngredients();
}

function clearIngredients() {
  for (let box of document.querySelectorAll("#choices input:checked")) {
    box.checked = false;
  }
  updateSelectedIngredients();
  byId("results").textContent = "";
  byId("result-count").textContent = "재료를 고르고 찾기를 눌러 주세요.";
  byId("ingredient-query").focus();
}

function findRecipes() {
  let selected = document.querySelectorAll("#choices input:checked");
  let results = byId("results");
  results.textContent = "";
  if (selected.length == 0) {
    byId("result-count").textContent = "재료를 한 가지 이상 골라 주세요.";
    return;
  }
  for (let index of recipeOrder) {
    let matches = true;
    for (let box of selected) {
      if (recipes[index].ingredients.indexOf(box.value) == -1) {
        matches = false;
        break;
      }
    }
    if (matches) {
      addCard(results, index);
    }
  }
  let count = results.children.length;
  let names = [];
  for (let box of selected) names.push(box.value);
  let summary = count ? count + "가지 요리" : "일치하는 레시피가 없어요.";
  byId("result-count").textContent = names.join(" · ") + " / " + summary;
}

function fillFeature(page, recipe) {
  setPhoto(byId(page + "-photo"), recipe, recipe.name);
  byId(page + "-name").textContent = recipe.name;
  byId(page + "-time").textContent = mealTime(recipe) + (recipe.difficulty ? " · " + recipe.difficulty : "");
  byId(page + "-note").textContent = recipe.note;
  byId(page + "-note").hidden = !recipe.note;
}

function pickRandom() {
  let level = byId("random-level").value;
  let candidates = [];
  for (let i = 0; i < recipes.length; i++) {
    if (!level || recipes[i].difficulty == level) candidates.push(i);
  }
  let count = candidates.length;
  byId("random-feature").hidden = count == 0;
  byId("random-status").textContent = "";
  if (count == 0) {
    randomIndex = -1;
    byId("random-status").textContent = "이 난이도에 등록된 레시피가 없어요.";
    return;
  }

  // 같은 난이도에 다른 요리가 있으면 직전 추천을 뺀다.
  let previous = candidates.indexOf(randomIndex);
  if (count > 1 && previous != -1) candidates.splice(previous, 1);
  randomIndex = candidates[Math.floor(Math.random() * candidates.length)];
  fillFeature("random", recipes[randomIndex]);
  byId("again").disabled = count == 1;
  if (count == 1) byId("random-status").textContent = "이 조건의 레시피는 1개예요.";
}

function showRecipe(index) {
  let recipe = recipes[index];
  if (!recipe) return;
  previousPage = currentPage;
  previousButton = document.activeElement;
  fillFeature("detail", recipe);
  byId("amounts").textContent = "";
  byId("steps").textContent = "";
  for (let i = 0; i < recipe.ingredients.length; i++) {
    addText(byId("amounts"), "li", (recipe.ingredients[i] + " " + recipe.amounts[i]).trim());
  }
  for (let step of recipe.steps) {
    if (step.trim()) addText(byId("steps"), "li", step.trim());
  }
  showPage("detail");
}

function goBack() {
  showPage(previousPage);
  if (previousButton) previousButton.focus();
}
