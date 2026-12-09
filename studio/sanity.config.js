import { defineConfig, defineField, defineType } from 'sanity';
import { structureTool } from 'sanity/structure';

function copyField(name, title, type = 'string') {
    return defineField({ name, title, type, validation: rule => rule.required() });
}

const faqCopy = (name, title) => defineField({
    name, title, type: 'object',
    fields: [copyField('question', 'Question'), copyField('answer', 'Answer', 'text')],
    validation: rule => rule.required(),
});

export default defineConfig({
    name: 'splendid-site',
    title: 'Splendid Moving',
    projectId: 'xfehsq1r',
    dataset: 'production',
    plugins: [structureTool()],
    schema: {
        types: [
            defineType({
                name: 'movingArticle', title: 'Blog post', type: 'document',
                fields: [
                    defineField({
                        name: 'path', title: 'Website path', type: 'string',
                        description: 'Use blog/your-post-title. Keep the path of a published post unchanged.',
                        readOnly: ({ document }) => Boolean(document?._id?.replace(/^drafts\./, '').startsWith('movingArticle.')),
                        validation: rule => rule.required().regex(/^blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/),
                    }),
                    copyField('heading', 'Page heading'),
                    copyField('title', 'SEO title'),
                    copyField('description', 'SEO description', 'text'),
                    copyField('summary', 'Blog listing summary', 'text'),
                    defineField({ name: 'category', title: 'Category', type: 'string' }),
                    defineField({
                        name: 'markdown', title: 'Article body (Markdown)', type: 'text', rows: 25,
                        description: 'Start headings at level two. Existing guide-panel and calculator tags embed website features.',
                        validation: rule => rule.required().custom(value => !/^#\s/m.test(value || '') || 'Use level-two headings in the article body.'),
                    }),
                ],
                preview: { select: { title: 'heading', subtitle: 'path' } },
            }),
            defineType({
                name: 'movingFaq', title: 'Website FAQ', type: 'document',
                fields: [
                    defineField({ name: 'key', title: 'Website placement', type: 'string', readOnly: true }),
                    faqCopy('en', 'English'),
                    faqCopy('ko', 'Korean'),
                    faqCopy('es', 'Spanish'),
                ],
                preview: { select: { title: 'en.question', subtitle: 'key' } },
            }),
        ],
        templates: templates => templates.filter(template => template.schemaType !== 'movingFaq'),
    },
});
