if (typeof navigator.modelContext?.registerTool === "function") {
  const markdown = document.querySelector('link[rel="alternate"][type="text/markdown"]');

  navigator.modelContext.registerTool({
    name: "ler_portfolio",
    description: "Lê a página atual do portfólio de Luis Fellipe em Markdown.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
    async execute() {
      const response = await fetch(markdown.href);
      if (!response.ok) {
        throw new Error("Erro ao carregar a página em Markdown.");
      }
      return { content: [{ type: "text", text: await response.text() }] };
    }
  });
}
