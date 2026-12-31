const assert = require('node:assert/strict')
const { describe, it } = require('node:test')
const { Template } = require('../cjs/template')

describe('parseVars', () => {
	const template = new Template({
		id1:     1,
		numLoop: [1, 2],
		one:     'found'
	})
	template.doLiteral = false

	it('conditionFalse', async () => {
		template.setSource('<article data-id="{?id0}" data-another="{one}"></article>')
		assert.deepEqual(await template.parseVars(), '<article data-another="found"></article>')
	})
	it('conditionTrue', async () => {
		template.setSource('<article data-id="{?id1}" data-another="{one}"></article>')
		assert.deepEqual(await template.parseVars(), '<article data-id="1" data-another="found"></article>')
	})
	it('handles independent conditional attributes on the same element', async () => {
		const source = '<form data-if-allow-new="{allowNew}" data-allow-new data-end-allow-new'
			+ ' data-if-files="{files}" enctype="multipart/form-data" data-end-files></form>'
		const render = (allowNew, files) => new Template({ allowNew, files }).parseBuffer(source)

		assert.match(await render(false, false), /^<form\s*><\/form>$/)
		assert.match(await render(false, true), /^<form\s+enctype="multipart\/form-data"\s*><\/form>$/)
		assert.match(await render(true, false), /^<form\s+data-allow-new\s*><\/form>$/)
		assert.match(await render(true, true), /^<form\s+data-allow-new\s+enctype="multipart\/form-data"\s*><\/form>$/)
	})
	it('ignores marker suffixes and keeps similar attribute names', async () => {
		const source = '<input data-iframe="ok" data-if-first="{missing}" disabled'
			+ ' data-end-other\n data-if="{id1}" checked data-end-last data-ending>'

		template.setSource(source)
		assert.match(await template.parseVars(), /^<input data-iframe="ok"\s+checked\s+data-ending>$/)
	})
	it('rejects a skipped conditional attribute block without an end marker', async () => {
		const source = '<input data-if-test="{missing}" disabled>'

		await assert.rejects(new Template({}).parseBuffer(source), /Missing data-end matching data-if/)
	})
	it('renders data-style as style for literal and dynamic declarations', async () => {
		const source = '<li data-style="{?style}" data-id="{id1}"></li>'
			+ '<span data-style="color:{color};background:{background}"></span>'
			+ '<i data-style="display:none" data-style-name="compact"></i>'
		const data = { id1: 1, style: '--column:2;', color: 'red', background: 'white' }
		assert.equal(await new Template(data).parseBuffer(source),
			'<li style="--column:2;" data-id="1"></li>'
			+ '<span style="color:red;background:white"></span>'
			+ '<i style="display:none" data-style-name="compact"></i>')
		assert.equal(await new Template({}).parseBuffer('<li data-style="{?style}" role="listitem"></li>'),
			'<li role="listitem"></li>')
		const literal = new Template(data)
		literal.doExpression = false
		assert.equal(await literal.parseBuffer(source), source)
	})
	it('empty', async () => {
		template.setSource('')
		assert.deepEqual(await template.parseVars(), '')
	})
	it('numLoop', async () => {
		template.setSource(`
			<ul>
				<!--numLoop-->
				<li>Hello{.}</li>
				<!--end-->
			</ul>
		`)
		assert.deepEqual(await template.parseVars(), `
			<ul>
				<li>Hello1</li>
				<li>Hello2</li>
			</ul>
		`)
	})
})
