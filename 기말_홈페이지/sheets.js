const appsScriptUrl = "https://script.google.com/macros/s/AKfycbz7sL5I9T2OX0pm-bpF6IG4Vd6KcVbURgEXfLFjasSD2REjBztjUo7BE1yKcSEtReIH/exec";
let requestNumber = 0;

// 스크립트 응답은 index.html을 파일로 열어도 받을 수 있다.
function requestRecipeData() {
  return new Promise(function (resolve, reject) {
    const callback = "recipeData" + (++requestNumber);
    const script = document.createElement("script");
    const timer = setTimeout(fail, 12000);

    function cleanUp() {
      clearTimeout(timer);
      delete window[callback];
      script.onload = null;
      script.onerror = null;
      script.remove();
    }

    function fail() {
      cleanUp();
      reject(new Error("레시피 응답이 없습니다."));
    }

    window[callback] = function (data) {
      cleanUp();
      resolve(data);
    };
    script.onerror = fail;
    script.onload = fail;
    script.src = appsScriptUrl + "?callback=" + callback;
    document.head.appendChild(script);
  });
}

function cell(row, index) {
  return String(row[index] ?? "").trim();
}

// 레시피 ID로 '레시피'와 '재료'의 행을 연결한다.
function joinRecipeData(data) {
  const list = [];
  const byRecipeId = new Map();

  for (let row of data.recipes) {
    const id = cell(row, 0);
    const name = cell(row, 1);
    if (!id || !name || byRecipeId.has(id)) continue;
    const recipe = {
      name: name,
      minutes: cell(row, 2),
      photo: cell(row, 3),
      note: cell(row, 4),
      steps: cell(row, 5).split("\n"),
      difficulty: cell(row, 6),
      ingredients: [],
      amounts: []
    };
    byRecipeId.set(id, recipe);
    list.push(recipe);
  }

  for (let row of data.ingredients) {
    const recipe = byRecipeId.get(cell(row, 0));
    const name = cell(row, 1);
    if (recipe && name) {
      recipe.ingredients.push(name);
      recipe.amounts.push(cell(row, 2));
    }
  }
  return list;
}

async function loadRecipes() {
  byId("retry").hidden = true;
  byId("status").textContent = "레시피를 불러오는 중이에요.";
  try {
    const data = await requestRecipeData();
    if (data.schema !== 1 || !Array.isArray(data.recipes) || !Array.isArray(data.ingredients)) {
      throw new Error("Apps Script에서 레시피를 읽지 못했습니다.");
    }
    recipes = joinRecipeData(data);
  } catch (error) {
    console.error(error);
    byId("status").textContent = "레시피를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.";
    byId("retry").hidden = false;
    return;
  }
  if (recipes.length == 0) {
    byId("status").textContent = "아직 등록된 레시피가 없어요.";
    byId("retry").hidden = false;
    return;
  }
  startWiki();
}

loadRecipes();
