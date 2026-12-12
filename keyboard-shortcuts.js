/*
<div class="student-card vstack">
	<input class="name" placeholder="Name"/>
	<input class="award" placeholder="Award"/>
</div>
*/
function createStudentCard(name = "", awards = []) {
	const student = document.createElement('div')
	student.className = 'student-card vstack'

	const nameInput = document.createElement("input")
	nameInput.className = "name"
	nameInput.placeholder = "Name"
	nameInput.value = name
	student.appendChild(nameInput)

	for (const awardValue of awards) {
		const awardInput = document.createElement("input")
		awardInput.className = "award"
		awardInput.placeholder = "Award"
		awardInput.value = awardValue
		student.appendChild(awardInput)
	}

	return student
}

function addStudentCardAndFocusName() {
	const studentsContainer = document.getElementById("students")
	const student = createStudentCard()
	studentsContainer.appendChild(student)
	student.getElementsByClassName("name")[0].focus()

	console.warn("Added student!")
	return student
}

function addAwardFieldAndFocus(student) {
	const award = document.createElement('input')
	award.className = "award"
	award.placeholder = "Award"

	student.appendChild(award)
	award.focus()

	console.warn("Added award!")
	return award
}

function parseCSV(text) {
	const source = text.replace(/^\uFEFF/, "")
	const rows = []
	let row = []
	let field = ""
	let inQuotes = false
	let quoteClosed = false

	const finishRecord = () => {
		row.push(field)
		rows.push(row)
		row = []
		field = ""
		quoteClosed = false
	}

	for (let i = 0; i < source.length; i++) {
		const char = source[i]

		if (inQuotes) {
			if (char === '"') {
				if (source[i + 1] === '"') {
					field += '"'
					i++
				} else {
					inQuotes = false
					quoteClosed = true
				}
			} else {
				field += char
			}
			continue
		}

		if (quoteClosed) {
			if (char === ",") {
				row.push(field)
				field = ""
				quoteClosed = false
			} else if (char === "\r" || char === "\n") {
				finishRecord()
				if (char === "\r" && source[i + 1] === "\n") i++
			} else {
				throw new Error("Unexpected character after a quoted CSV field.")
			}
			continue
		}

		if (char === '"') {
			if (field.length > 0) {
				throw new Error("Unexpected quote in an unquoted CSV field.")
			}
			inQuotes = true
		} else if (char === ",") {
			row.push(field)
			field = ""
		} else if (char === "\r" || char === "\n") {
			finishRecord()
			if (char === "\r" && source[i + 1] === "\n") i++
		} else {
			field += char
		}
	}

	if (inQuotes) {
		throw new Error("CSV contains an unclosed quoted field.")
	}
	if (field.length > 0 || row.length > 0 || quoteClosed) {
		row.push(field)
		rows.push(row)
	}

	return rows
}

function parseStudentsCSV(text) {
	const rows = parseCSV(text)
	if (rows.length === 0) {
		throw new Error("The CSV file is empty.")
	}

	const header = rows[0].map(value => value.trim().toLowerCase())
	if (header.length !== 2 /*|| header[0] !== "student" || header[1] !== "award"*/) {
		throw new Error('Expected the CSV headers "Student,Award".')
	}

	const studentsByName = new Map()
	for (let i = 1; i < rows.length; i++) {
		const values = rows[i]
		if (values.every(value => value.trim() === "")) continue
		if (values.length > 2) {
			throw new Error(`CSV row ${i + 1} has more than two columns.`)
		}

		const name = (values[0] ?? "").trim()
		const award = (values[1] ?? "").trim()
		if (!name) {
			throw new Error(`CSV row ${i + 1} has an award but no student name.`)
		}

		if (!studentsByName.has(name)) studentsByName.set(name, [])
		if (award) studentsByName.get(name).push(award)
	}

	return Array.from(studentsByName, ([name, awards]) => ({ name, awards }))
}

function exportStudentsCSV() {
	const rows = [["Student", "Award"]]
	const students = document.querySelectorAll("#students .student-card")

	for (const student of students) {
		const name = student.querySelector(".name").value
		if (!name.trim()) continue

		const awards = Array.from(student.querySelectorAll(".award"))
			.map(input => input.value)
			.filter(award => award.trim())

		if (awards.length === 0) {
			rows.push([name, ""])
		} else {
			for (const award of awards) rows.push([name, award])
		}
	}

	const csv = rows
		.map(row => row.map(value => `"${value.replace(/"/g, '""')}"`).join(","))
		.join("\r\n")
	const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
	const url = URL.createObjectURL(blob)
	const link = document.createElement("a")
	link.href = url
	link.download = "awards.csv"
	link.click()
	setTimeout(() => URL.revokeObjectURL(url), 0)
}

async function importStudentsCSV(event) {
	const fileInput = event.currentTarget
	const file = fileInput.files[0]
	if (!file) return

	try {
		const importedStudents = parseStudentsCSV(await file.text())
		const hasCurrentData = Array.from(
			document.querySelectorAll("#students input")
		).some(input => input.value.trim())

		if (
			hasCurrentData &&
			!window.confirm("Importing this CSV will replace the current student list. Continue?")
		) {
			return
		}

		const studentsContainer = document.getElementById("students")
		studentsContainer.replaceChildren()
		for (const { name, awards } of importedStudents) {
			studentsContainer.appendChild(createStudentCard(name, awards))
		}
		if (importedStudents.length === 0) addStudentCardAndFocusName()

		generateSlidesPDF(false)
		window.alert(`Imported ${importedStudents.length} student(s).`)
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		window.alert(`Could not import CSV: ${message}`)
	} finally {
		fileInput.value = ""
	}
}


/*********************/
var shiftIsDown = false
/*********************/



function onEnterPressed() {
	const focused = document.activeElement

	if (!focused.value) {
		console.warn("Entered, but has no value")
		return
	}

	if (focused.className == "name") {
		const student = focused.parentElement
		addAwardFieldAndFocus(student)

	} else if (focused.className = "award") {

		if (shiftIsDown) {
			const student = focused.parentElement
			addAwardFieldAndFocus(student)
		} else {
			addStudentCardAndFocusName()
		}

	}
}

window.addEventListener("keydown", (event) => {
	switch (event.key) {
		case "Enter":
			onEnterPressed()
			console.log("Enter down, shift:", shiftIsDown)
			break
		case "Tab":
			console.log("Tab down, shift:", shiftIsDown)
			break
		case "Shift":
			shiftIsDown = true
			console.debug("Shift down")
			break

	}
})

window.addEventListener("keyup", (event) => {
	generateSlidesPDF(false) // false = preview, don't save to PDF yet
	switch (event.key) {
		case "Shift":
			shiftIsDown = false
			console.debug("Shift up")
	}
})

document.addEventListener("DOMContentLoaded", (self) => {
	addStudentCardAndFocusName()
	document.getElementById("csv-import-button").addEventListener("click", () => {
		document.getElementById("csv-file").click()
	})
	document.getElementById("csv-export-button").addEventListener("click", exportStudentsCSV)
	document.getElementById("csv-file").addEventListener("change", importStudentsCSV)
	console.log("Loaded page!")
})