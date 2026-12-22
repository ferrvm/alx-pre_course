(function () {
  "use strict";

  var DEFAULT_CONTENT = window.SITE_CONTENT || {};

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

  function renderSite(data) {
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

  /* ---------- Start ---------- */

  renderSite(normalise(DEFAULT_CONTENT));
})();
