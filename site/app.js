(function () {
  "use strict";

  var STORAGE_KEY = "personal-site-content-v1";
  var DEFAULT_CONTENT = window.SITE_CONTENT || {};
  var fieldCounter = 0;

  var state = {
    data: null
  };

  /* ---------- Data helpers ---------- */

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function asText(value, fallback) {
    if (typeof value === "string") {
      return value;
    }
    return typeof fallback === "string" ? fallback : "";
  }

  function asList(value, fallback) {
    var source = Array.isArray(value) ? value : fallback;
    if (!Array.isArray(source)) {
      return [];
    }
    return source
      .filter(function (item) {
        return typeof item === "string";
      })
      .map(function (item) {
        return item.trim();
      })
      .filter(Boolean);
  }

  function normalise(raw) {
    var base = clone(DEFAULT_CONTENT);
    var source = raw && typeof raw === "object" ? raw : {};
    var data = {
      name: asText(source.name, base.name),
      role: asText(source.role, base.role),
      tagline: asText(source.tagline, base.tagline),
      about: asText(source.about, base.about),
      skills: asList(source.skills, base.skills),
      projects: [],
      email: asText(source.email, base.email),
      github: asText(source.github, base.github),
      linkedin: asText(source.linkedin, base.linkedin)
    };

    var projects = Array.isArray(source.projects) ? source.projects : base.projects;
    if (Array.isArray(projects)) {
      projects.forEach(function (project) {
        if (!project || typeof project !== "object") {
          return;
        }
        data.projects.push({
          title: asText(project.title),
          description: asText(project.description),
          tags: asList(project.tags),
          link: asText(project.link)
        });
      });
    }

    return data;
  }

  function loadContent() {
    var stored = null;
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        stored = JSON.parse(raw);
      }
    } catch (error) {
      stored = null;
    }
    return stored ? normalise(stored) : normalise(DEFAULT_CONTENT);
  }

  function persistContent() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
      return true;
    } catch (error) {
      setStatus("This browser cannot save your changes. Use Download content.js instead.");
      return false;
    }
  }

  function parseList(value) {
    var seen = {};
    return value
      .split(/[,\n]/)
      .map(function (item) {
        return item.trim();
      })
      .filter(function (item) {
        if (!item || seen[item.toLowerCase()]) {
          return false;
        }
        seen[item.toLowerCase()] = true;
        return true;
      });
  }

  function externalUrl(value) {
    var trimmed = (value || "").trim();
    if (!trimmed) {
      return "";
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
        return "";
      }
      trimmed = "https://" + trimmed;
    }
    try {
      var url = new URL(trimmed);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return "";
      }
      return url.href;
    } catch (error) {
      return "";
    }
  }

  function mailtoUrl(value) {
    var trimmed = (value || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "";
    }
    return "mailto:" + trimmed;
  }

  /* ---------- DOM helpers ---------- */

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined || value === false) {
          return;
        }
        if (key === "class") {
          node.className = value;
        } else if (key === "text") {
          node.textContent = value;
        } else {
          node.setAttribute(key, value === true ? "" : String(value));
        }
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) {
        return;
      }
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  /* ---------- Render the page ---------- */

  function renderSite() {
    var data = state.data;
    var site = document.getElementById("site");
    var name = data.name.trim();
    var role = data.role.trim();
    var tagline = data.tagline.trim();
    var about = data.about.trim();

    site.textContent = "";

    site.appendChild(
      el("header", { class: "hero" }, [
        el("h1", { class: "hero-name", text: name || "Personal site" }),
        role ? el("p", { class: "hero-role", text: role }) : null,
        tagline ? el("p", { class: "hero-tagline", text: tagline }) : null
      ])
    );

    function addSection(id, heading, contentNodes) {
      site.appendChild(
        el("section", { class: "section", "aria-labelledby": id }, [
          el("h2", { class: "section-heading", id: id, text: heading }),
          el("div", { class: "section-body" }, contentNodes)
        ])
      );
    }

    if (about) {
      addSection("about-heading", "About", [el("p", { text: about })]);
    }

    var projectItems = data.projects
      .filter(function (project) {
        return project.title.trim() || project.description.trim();
      })
      .map(function (project) {
        var title = project.title.trim() || "Untitled project";
        var url = externalUrl(project.link);
        var titleNode = url
          ? el("a", {
              href: url,
              target: "_blank",
              rel: "noopener noreferrer",
              text: title
            })
          : el("span", { text: title });

        var metaNodes = [];
        var tags = asList(project.tags);
        if (tags.length) {
          metaNodes.push(
            el(
              "ul",
              { class: "tag-list", "aria-label": "Tags" },
              tags.map(function (tag) {
                return el("li", { class: "tag", text: tag });
              })
            )
          );
        }
        if (url) {
          metaNodes.push(
            el("a", {
              class: "project-link",
              href: url,
              target: "_blank",
              rel: "noopener noreferrer",
              text: "Visit project"
            })
          );
        }

        return el("li", { class: "project" }, [
          el("h3", { class: "project-title" }, [titleNode]),
          project.description.trim()
            ? el("p", { class: "project-description", text: project.description.trim() })
            : null,
          metaNodes.length ? el("div", { class: "project-meta" }, metaNodes) : null
        ]);
      });

    if (projectItems.length) {
      addSection("work-heading", "Selected work", [
        el("ul", { class: "project-list" }, projectItems)
      ]);
    }

    var skills = asList(data.skills);
    if (skills.length) {
      addSection("skills-heading", "Skills", [
        el(
          "ul",
          { class: "tag-list", "aria-label": "Skills" },
          skills.map(function (skill) {
            return el("li", { class: "tag", text: skill });
          })
        )
      ]);
    }

    var contactNodes = [];
    var email = data.email.trim();
    var emailHref = mailtoUrl(email);
    if (emailHref) {
      contactNodes.push(
        el("p", { class: "contact-email" }, [
          el("a", { href: emailHref, text: email })
        ])
      );
    }
    var socials = [];
    var githubUrl = externalUrl(data.github);
    if (githubUrl) {
      socials.push(
        el("li", null, [
          el("a", {
            href: githubUrl,
            target: "_blank",
            rel: "noopener noreferrer",
            text: "GitHub"
          })
        ])
      );
    }
    var linkedinUrl = externalUrl(data.linkedin);
    if (linkedinUrl) {
      socials.push(
        el("li", null, [
          el("a", {
            href: linkedinUrl,
            target: "_blank",
            rel: "noopener noreferrer",
            text: "LinkedIn"
          })
        ])
      );
    }
    if (socials.length) {
      contactNodes.push(el("ul", { class: "social-list" }, socials));
    }
    if (contactNodes.length) {
      addSection("contact-heading", "Contact", contactNodes);
    }

    site.appendChild(
      el("footer", { class: "site-footer" }, [
        el("p", { text: "© " + new Date().getFullYear() + (name ? " " + name : "") })
      ])
    );

    document.title = name ? name + (role ? " · " + role : "") : "Personal site";
    var description = tagline || role || about;
    var meta = document.querySelector('meta[name="description"]');
    if (meta && description) {
      meta.setAttribute("content", description);
    }
  }

  /* ---------- Build the details panel ---------- */

  function field(labelText, value, options) {
    options = options || {};
    var id = "field-" + ++fieldCounter;
    var control = options.multiline
      ? el("textarea", {
          id: id,
          name: id,
          rows: options.rows || 3,
          placeholder: options.placeholder || null
        })
      : el("input", {
          id: id,
          name: id,
          type: options.type || "text",
          inputmode: options.inputmode || null,
          placeholder: options.placeholder || null
        });
    control.value = value;
    control.addEventListener("input", function () {
      options.onInput(control.value);
    });

    var hintId = options.hint ? id + "-hint" : null;
    if (hintId) {
      control.setAttribute("aria-describedby", hintId);
    }

    return el("div", { class: "field" }, [
      el("label", { for: id, text: labelText }),
      hintId ? el("p", { class: "field-hint", id: hintId, text: options.hint }) : null,
      control
    ]);
  }

  function group(legendText, children) {
    return el("fieldset", { class: "editor-group" }, [
      el("legend", { text: legendText })
    ].concat(children));
  }

  function projectEditor(project, index) {
    function update(fieldName) {
      return function (value) {
        project[fieldName] = value;
        updateLive();
      };
    }

    var removeButton = el("button", {
      type: "button",
      class: "button-remove",
      "aria-label": "Remove project " + (index + 1),
      text: "Remove"
    });
    removeButton.addEventListener("click", function () {
      state.data.projects.splice(index, 1);
      buildEditor();
      updateLive();
    });

    return el("div", { class: "project-editor" }, [
      el("div", { class: "project-editor-head" }, [
        el("h3", { text: "Project " + (index + 1) }),
        removeButton
      ]),
      field("Title", project.title, { onInput: update("title") }),
      field("Description", project.description, {
        multiline: true,
        rows: 2,
        onInput: update("description")
      }),
      field("Tags", project.tags.join(", "), {
        hint: "Separate with commas.",
        onInput: function (value) {
          project.tags = parseList(value);
          updateLive();
        }
      }),
      field("Link", project.link, {
        type: "url",
        inputmode: "url",
        placeholder: "https://",
        onInput: update("link")
      })
    ]);
  }

  function buildEditor() {
    var data = state.data;
    var form = document.getElementById("editor-form");
    form.textContent = "";

    form.appendChild(
      group("Basics", [
        field("Name", data.name, {
          onInput: function (value) {
            data.name = value;
            updateLive();
          }
        }),
        field("Role or headline", data.role, {
          onInput: function (value) {
            data.role = value;
            updateLive();
          }
        }),
        field("Short tagline", data.tagline, {
          multiline: true,
          rows: 2,
          onInput: function (value) {
            data.tagline = value;
            updateLive();
          }
        }),
        field("About you", data.about, {
          multiline: true,
          rows: 4,
          onInput: function (value) {
            data.about = value;
            updateLive();
          }
        })
      ])
    );

    form.appendChild(
      group("Skills", [
        field("Skills", data.skills.join(", "), {
          hint: "Separate with commas. Leave empty to hide the section.",
          onInput: function (value) {
            data.skills = parseList(value);
            updateLive();
          }
        })
      ])
    );

    var projectNodes = data.projects.map(function (project, index) {
      return projectEditor(project, index);
    });
    var addButton = el("button", {
      type: "button",
      class: "button-add",
      text: "Add project"
    });
    addButton.addEventListener("click", function () {
      data.projects.push({
        title: "",
        description: "",
        tags: [],
        link: ""
      });
      buildEditor();
      var editors = form.querySelectorAll(".project-editor");
      var last = editors[editors.length - 1];
      if (last) {
        last.scrollIntoView({ block: "nearest" });
        var input = last.querySelector("input");
        if (input) {
          input.focus();
        }
      }
    });
    form.appendChild(group("Projects", projectNodes.concat([addButton])));

    form.appendChild(
      group("Contact links", [
        field("Email", data.email, {
          type: "email",
          inputmode: "email",
          onInput: function (value) {
            data.email = value;
            updateLive();
          }
        }),
        field("GitHub URL", data.github, {
          type: "url",
          inputmode: "url",
          placeholder: "https://github.com/your-name",
          onInput: function (value) {
            data.github = value;
            updateLive();
          }
        }),
        field("LinkedIn URL", data.linkedin, {
          type: "url",
          inputmode: "url",
          placeholder: "https://www.linkedin.com/in/your-name",
          onInput: function (value) {
            data.linkedin = value;
            updateLive();
          }
        })
      ])
    );

  }

  function updateLive() {
    renderSite();
    persistContent();
  }

  /* ---------- Panel actions ---------- */

  function setStatus(message) {
    var status = document.getElementById("editor-status");
    if (status) {
      status.textContent = message;
    }
  }

  function buildContentFile(data) {
    return [
      "/*",
      " * Personal site content.",
      " * Generated with the \"Fill in your details\" panel.",
      " * Replace site/content.js with this file to publish your details.",
      " */",
      "window.SITE_CONTENT = " + JSON.stringify(data, null, 2) + ";",
      ""
    ].join("\n");
  }

  function downloadContent() {
    var payload = buildContentFile(state.data);
    var blob = new Blob([payload], { type: "text/javascript" });
    var url = URL.createObjectURL(blob);
    var link = el("a", { href: url, download: "content.js" });
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    setStatus("Downloaded content.js. Replace site/content.js with it to publish your details.");
  }

  function resetContent() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Nothing stored yet or storage is blocked.
    }
    state.data = normalise(DEFAULT_CONTENT);
    renderSite();
    buildEditor();
    setStatus("Reset to sample content.");
  }

  /* ---------- Start ---------- */

  function init() {
    state.data = loadContent();

    renderSite();
    buildEditor();

    var panel = document.getElementById("editor");
    var toggle = document.getElementById("editor-toggle");
    var closeButton = document.getElementById("editor-close");

    function openEditor() {
      panel.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      closeButton.focus();
    }

    function closeEditor() {
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }

    toggle.addEventListener("click", function () {
      if (panel.hidden) {
        openEditor();
      } else {
        closeEditor();
      }
    });

    closeButton.addEventListener("click", closeEditor);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        closeEditor();
      }
    });

    document.getElementById("editor-form").addEventListener("submit", function (event) {
      event.preventDefault();
    });
    document.getElementById("download-content").addEventListener("click", downloadContent);
    document.getElementById("reset-content").addEventListener("click", resetContent);
  }

  init();
})();
