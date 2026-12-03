-- יחידה:דף ראשי
-- תכנים מתחלפים לדף הראשי: ערך מומלץ, תמונה נבחרת, אירועי היום בלוח העברי, הידעת.
-- הרשימות נמצאות ב[[יחידה:דף ראשי/נתונים]].
local p = {}
local data = require('Module:דף ראשי/נתונים')
local lang = mw.language.getContentLanguage()

local function dayIndex(offset)
	local y = tonumber(lang:formatDate('Y', nil, true))
	local z = tonumber(lang:formatDate('z', nil, true))
	return y * 366 + z + (offset or 0)
end

local function pick(list, offset)
	return list[(dayIndex(offset) % #list) + 1]
end

local function stripTemplates(s)
	local n
	repeat s, n = s:gsub('{{[^{}]*}}', '') until n == 0
	return s
end

local function clean(s)
	s = s:gsub('<ref[^>]-/>', '')
	s = s:gsub('<ref[^>]->.-</ref>', '')
	s = stripTemplates(s)
	s = s:gsub('%[%[קובץ:[^%[%]]-%]%]', '')
	s = s:gsub('%s+', ' ')
	return mw.text.trim(s)
end

-- קישורים לערכים שעדיין אינם קיימים מוצגים כטקסט רגיל
local function unredlink(s)
	return (s:gsub('%[%[([^%[%]|]+)|?([^%[%]]*)%]%]', function(target, label)
		local t = mw.title.new(target)
		if t and t.namespace == 0 and not t.exists then
			return label ~= '' and label or target
		end
		return nil
	end))
end

local function shorten(s, max)
	if mw.ustring.len(s) <= max then return s end
	local cut = mw.ustring.sub(s, 1, max)
	local last = nil
	local i = 1
	while true do
		local a = mw.ustring.find(cut, '%. ', i)
		if not a then break end
		last = a
		i = a + 1
	end
	if last and last > max * 0.5 then
		return mw.ustring.sub(cut, 1, last)
	end
	return cut .. '…'
end

local function infobox(content, key)
	local v = content:match('\n|%s*' .. key .. '%s*=%s*([^\n]*)')
	if v then v = mw.text.trim(v) end
	if v == '' then v = nil end
	return v
end

local function lead(content)
	local body = stripTemplates(content)
	for line in body:gmatch('[^\n]+') do
		if line:sub(1, 3) == "'''" then
			return clean(line)
		end
	end
	return nil
end

-- ערך מומלץ
function p.featured(frame)
	local title = pick(data.featured)
	local t = mw.title.new(title)
	local content = t and t:getContent()
	if not content then return '[[' .. title .. ']]' end
	local img = infobox(content, 'תמונה')
	if img and img:find('{{', 1, true) then img = nil end
	if not img then
		img = content:match('%[%[קובץ:([^|%]]+)')
	end
	local text = unredlink(shorten(lead(content) or '', tonumber(frame.args.max) or 950))
	local out = {}
	table.insert(out, '<div class="wcm-feat">')
	if img then
		table.insert(out, '<div class="wcm-feat-media">[[קובץ:' .. img .. '|' .. (frame.args.width or '320px') .. '|link=' .. title .. '|alt=' .. title .. ']]</div>')
	end
	table.insert(out, '<div class="wcm-feat-body">')
	table.insert(out, '<div class="wcm-feat-name">[[' .. title .. ']]</div>')
	table.insert(out, '<div class="wcm-feat-text">' .. text .. '</div>')
	table.insert(out, '<div class="wcm-more">[[' .. title .. '|להמשך הערך ←]]</div>')
	table.insert(out, '</div></div>')
	return table.concat(out, '\n')
end

-- עוד ערכים מומלצים: הערכים הבאים ברשימה, כאריחים קטנים
function p.more(frame)
	local n = tonumber(frame.args.n) or 3
	local out = {}
	for k = 1, n do
		local title = pick(data.featured, k)
		local t = mw.title.new(title)
		local content = t and t:getContent()
		if content then
			local img = infobox(content, 'תמונה')
			if img and img:find('{{', 1, true) then img = nil end
			if not img then img = content:match('%[%[קובץ:([^|%]]+)') end
			local cell = '<div class="wcm-mini">'
			if img then
				cell = cell .. '<div class="wcm-mini-img">[[קובץ:' .. img .. '|x120px|link=' .. title .. '|alt=]]</div>'
			end
			cell = cell .. '<div class="wcm-mini-t">[[' .. title .. ']]</div></div>'
			table.insert(out, cell)
		end
	end
	return '<div class="wcm-minis">' .. table.concat(out, '') .. '</div>'
end

local function isLandscape(img)
	local f = mw.title.new('קובץ:' .. img)
	local ok, w, h = pcall(function() return f.file.width, f.file.height end)
	return ok and w and h and w > h * 1.15
end

-- תמונה נבחרת: התמונה הראשית של ערך והכיתוב שלה
function p.picture(frame)
	local hero = frame.args.mode == 'hero'
	local n = #data.pictures
	for k = 0, n - 1 do
		local title = pick(data.pictures, 3 + k)
		local t = mw.title.new(title)
		local content = t and t:getContent()
		if content then
			local img = infobox(content, 'תמונה')
			if img and img:find('{{', 1, true) then img = nil end
			if img and (not hero or isLandscape(img)) then
				local cap = clean(infobox(content, 'כיתוב') or '')
				return '<div class="wcm-pic-img">[[קובץ:' .. img .. '|' .. (frame.args.width or '520px') .. '|link=' .. title .. '|alt=' .. cap .. ']]</div>\n'
					.. '<div class="wcm-pic-cap"><span class="wcm-pic-k">תמונה נבחרת</span> ' .. unredlink(cap) .. '. מתוך הערך [[' .. title .. ']].</div>'
			end
		end
	end
	return ''
end

-- היום בלוח העברי
function p.today(frame)
	local title = lang:formatDate('xhxjj xjx', nil, true)
	local n = tonumber(frame.args.n) or 5
	local t = mw.title.new(title)
	local content = t and t:getContent()
	if not content then
		return "''אין עדיין ערך על [[" .. title .. "]].''"
	end
	local sec = content:match('\n==%s*אירועים%s*==%s*\n(.-)\n==[^=]') or content:match('\n==%s*אירועים%s*==%s*\n(.*)$') or ''
	local items = {}
	for line in sec:gmatch('[^\n]+') do
		if line:match('^%*') then
			local s = clean(line:gsub('^%*+%s*', ''))
			if s ~= '' then table.insert(items, s) end
		end
	end
	local chosen = {}
	if #items <= n then
		chosen = items
	else
		for i = 0, n - 1 do
			table.insert(chosen, items[math.floor(i * (#items - 1) / (n - 1) + 0.5) + 1])
		end
	end
	local out = {}
	for _, s in ipairs(chosen) do
		table.insert(out, '* ' .. unredlink(shorten(s, 260)))
	end
	if #out == 0 then
		return "''אין אירועים רשומים לתאריך זה. ראו [[" .. title .. "]].''"
	end
	table.insert(out, '<div class="wcm-more">[[' .. title .. '|לכל אירועי ' .. title .. ' ←]]</div>')
	return table.concat(out, '\n')
end

-- הידעת?
function p.facts(frame)
	local n = tonumber(frame.args.n) or 4
	local list = data.facts
	local start = (dayIndex() * n) % #list
	local out = {}
	for i = 0, n - 1 do
		table.insert(out, '<div class="wcm-fact"><span class="wcm-fact-n">' .. (i + 1) .. '</span><div class="wcm-fact-t">' .. list[((start + i) % #list) + 1] .. '</div></div>')
	end
	return '<div class="wcm-facts">' .. table.concat(out, '\n') .. '</div>'
end

return p
