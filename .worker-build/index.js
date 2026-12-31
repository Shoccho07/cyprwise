var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// _lib/enquiry.ts
var TOPICS = ["company", "personal", "relocation"];
var TIMINGS = ["now", "three-months", "later", "already-here"];
var SOURCES = ["home", "salary", "founder", "mix", "residency", "cost", "checklist", "plan", "example", "guide", "direct"];
var EMAIL = /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]{2,}$/;
var clean = /* @__PURE__ */ __name((value, max, lines = false) => (typeof value === "string" ? value : "").replace(lines ? /[^\P{C}\n]/gu : /\p{C}/gu, " ").trim().slice(0, max), "clean");
var oneOf = /* @__PURE__ */ __name((value, options) => options.find((option) => option === value), "oneOf");
function readEnquiry(form) {
  if (clean(form.get("website"), 200) !== "") return null;
  if (form.get("consent") !== "yes") return null;
  const name = clean(form.get("name"), 100);
  const email = clean(form.get("email"), 200);
  const topic = oneOf(clean(form.get("topic"), 40), TOPICS);
  const timing = oneOf(clean(form.get("timing"), 40), TIMINGS);
  const advisers = form.getAll("adviser").map((value) => clean(value, 60)).filter((id) => /^[a-z0-9-]+$/.test(id)).slice(0, 3);
  if (!name || !EMAIL.test(email) || !topic || !timing || advisers.length === 0) return null;
  return {
    name,
    email,
    topic,
    timing,
    advisers: [...new Set(advisers)],
    country: clean(form.get("country"), 80),
    message: clean(form.get("message"), 2e3, true),
    figures: form.getAll("figure").map((value) => clean(value, 200)).filter(Boolean).slice(0, 12),
    source: oneOf(clean(form.get("source"), 40), SOURCES) ?? "direct"
  };
}
__name(readEnquiry, "readEnquiry");
var TOPIC_TEXT = { company: "Company and dividends", personal: "Personal tax and residency", relocation: "Relocation and permits" };
var TIMING_TEXT = {
  now: "As soon as possible",
  "three-months": "Within three months",
  later: "Later",
  "already-here": "Already in Cyprus"
};
function enquiryText(enquiry, reference) {
  return [
    `Reference: ${reference}`,
    "",
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Lives in: ${enquiry.country || "Not given"}`,
    `Topic: ${TOPIC_TEXT[enquiry.topic]}`,
    `Timing: ${TIMING_TEXT[enquiry.timing]}`,
    "",
    "Message:",
    enquiry.message || "None",
    "",
    ...enquiry.figures.length ? ["Figures the person chose to share (Cyprwise estimates):", ...enquiry.figures.map((line) => `- ${line}`), ""] : [],
    "The person agreed that Cyprwise passes these details to you so you can reply. Do not use them for anything else."
  ].join("\n");
}
__name(enquiryText, "enquiryText");

// _lib/types.ts
var redirect = /* @__PURE__ */ __name((location, status = 303) => new Response(null, { status, headers: { Location: location, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } }), "redirect");

// api/enquiry.ts
var MAX_BYTES = 2e4;
function adviserEmails(env) {
  try {
    return JSON.parse(env.ADVISER_EMAILS ?? "{}");
  } catch {
    return {};
  }
}
__name(adviserEmails, "adviserEmails");
async function sendMail(env, to, enquiry, reference) {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [to],
        reply_to: enquiry.email,
        subject: `New enquiry from Cyprwise (${reference})`,
        text: enquiryText(enquiry, reference)
      })
    });
    return response.ok;
  } catch {
    return false;
  }
}
__name(sendMail, "sendMail");
async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin !== new URL(request.url).origin) return redirect("/adviser?error=invalid");
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BYTES) return redirect("/adviser?error=invalid");
  let enquiry = null;
  try {
    enquiry = readEnquiry(await request.formData());
  } catch {
  }
  if (!enquiry) return redirect("/adviser?error=invalid");
  const reference = crypto.randomUUID().slice(0, 8).toUpperCase();
  const emails = adviserEmails(env);
  let accepted = false;
  for (const adviser of enquiry.advisers) {
    const address = emails[adviser];
    const sent = Boolean(address && env.RESEND_API_KEY && env.MAIL_FROM) && await sendMail(env, address, enquiry, reference);
    let stored = false;
    if (env.DB) {
      try {
        await env.DB.prepare(
          `INSERT INTO enquiries (reference, created_at, adviser, name, email, country, topic, timing, message, figures, source, sent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          reference,
          (/* @__PURE__ */ new Date()).toISOString(),
          adviser,
          enquiry.name,
          enquiry.email,
          enquiry.country,
          enquiry.topic,
          enquiry.timing,
          enquiry.message,
          enquiry.figures.join("\n"),
          enquiry.source,
          sent ? 1 : 0
        ).run();
        stored = true;
      } catch (error) {
        console.error("Enquiry could not be stored", reference, error instanceof Error ? error.message : "");
      }
    }
    accepted ||= sent || stored;
  }
  return accepted ? redirect(`/request-sent?ref=${reference}`) : redirect("/adviser?error=unavailable");
}
__name(onRequestPost, "onRequestPost");

// _lib/planKey.ts
var ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };
var SIGNATURE = { name: "ECDSA", hash: "SHA-256" };
var encode = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""), "encode");
var decode = /* @__PURE__ */ __name((text2) => Uint8Array.from(atob(text2.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0)), "decode");
var text = /* @__PURE__ */ __name((value) => new TextEncoder().encode(value), "text");
async function signPlan(transaction, privateKey) {
  const key = await crypto.subtle.importKey("pkcs8", decode(privateKey), ALGORITHM, false, ["sign"]);
  const payload = encode(text(transaction));
  return `${payload}.${encode(new Uint8Array(await crypto.subtle.sign(SIGNATURE, key, text(payload))))}`;
}
__name(signPlan, "signPlan");

// api/unlock.ts
async function onRequestGet({ request, env }) {
  const transaction = new URL(request.url).searchParams.get("order") ?? "";
  if (!/^txn_[a-z\d]{26}$/.test(transaction)) return redirect("/checkout?status=unknown");
  if (!env.PADDLE_API_KEY || !env.PADDLE_PRICE_ID || !env.PLAN_SIGNING_KEY) return redirect(`/checkout?status=unavailable&order=${transaction}`);
  const host = env.PADDLE_ENV === "sandbox" ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";
  try {
    const response = await fetch(`${host}/transactions/${transaction}`, {
      headers: { Authorization: `Bearer ${env.PADDLE_API_KEY}` }
    });
    if (response.status === 404) return redirect("/checkout?status=unknown");
    if (!response.ok) return redirect(`/checkout?status=unavailable&order=${transaction}`);
    const { data } = await response.json();
    if (!data?.items?.some((item) => item.price?.id === env.PADDLE_PRICE_ID)) return redirect("/checkout?status=unknown");
    if (data.status !== "paid" && data.status !== "completed") return redirect(`/checkout?status=pending&order=${transaction}`);
    return redirect(`/plan#key=${await signPlan(transaction, env.PLAN_SIGNING_KEY)}`);
  } catch {
    return redirect(`/checkout?status=unavailable&order=${transaction}`);
  }
}
__name(onRequestGet, "onRequestGet");

// go/[target].ts
var TARGETS = { adviser: "/adviser", plan: "/plan" };
async function onRequestGet2({ request, env, params }) {
  const target = String(params["target"]);
  const page = TARGETS[target];
  if (!page) return redirect("/", 302);
  const from = SOURCES.find((source) => source === new URL(request.url).searchParams.get("from")) ?? "direct";
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO clicks (day, target, source, total) VALUES (?, ?, ?, 1)
         ON CONFLICT (day, target, source) DO UPDATE SET total = total + 1`
      ).bind((/* @__PURE__ */ new Date()).toISOString().slice(0, 10), target, from).run();
    } catch {
    }
  }
  return redirect(target === "adviser" ? `${page}?from=${from}` : page, 302);
}
__name(onRequestGet2, "onRequestGet");

// ../.wrangler/tmp/pages-Cxz28H/functionsRoutes-0.3701636717941408.mjs
var routes = [
  {
    routePath: "/api/enquiry",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/unlock",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/go/:target",
    mountPath: "/go",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  }
];

// ../../.npm/_npx/32026684e21afda6/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode2 = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode2(value, key);
        });
      } else {
        params[key.name] = decode2(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode2 = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode2(token));
    } else {
      var prefix = escapeString(encode2(token.prefix));
      var suffix = escapeString(encode2(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
