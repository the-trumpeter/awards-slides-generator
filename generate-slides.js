
async function generatePDF() {
	// document.getElementById("slides").hidden=false;
	const { jsPDF } = window.jspdf;

	const pdf = new jsPDF({
		orientation: "landscape",
		unit: "mm",
		format: [297, 167.0625]
	});

	const slides = document.querySelectorAll(".slide");

	for (let i = 0; i < slides.length; i++) {
		const previewScale = Number.parseFloat(
			getComputedStyle(slides[i]).getPropertyValue("--debug-scale-denominator")
		) || 1;

		const canvas = await html2canvas(slides[i], {
			scale: 2 * previewScale,
			backgroundColor: "#172554"
		});

		const image = canvas.toDataURL("image/png");

		if (i > 0) {
			pdf.addPage();
		}

		pdf.addImage(
			image,
			"PNG",
			0,
			0,
			297,
			167.0625
		);
	}

	// document.getElementById("slides").hidden = true;

	pdf.save("awards.pdf");
}


class Slide {
	awards = {}; // {studentName: [award1, award2]}

	get html() {
		// <div class="slide">
		// 	<link rel="stylesheet" href="./slides.css">
		// 	<div id="body">
		// 		<table id="awards">
		// 			<tr>
		// 				<td class="name">John Doe</td>
		// 				<td class="awards">
		// 					Course Distinction: Music <br/>
		// 					Extra-Curricular Award
		// 				</td>
		// 			</tr>
		// 		</table>
		// 	</div>
		// </div>
		const table = document.createElement("table");	table.id = "awards"
		for (const [studentName, awards] of Object.entries(this.awards)) {
			const row = document.createElement("tr");	row.className = "student"
			const nameCell = document.createElement("td");	nameCell.className = "name";	nameCell.textContent = studentName
			const awardsCell = document.createElement("td");	awardsCell.className = "awards";	awardsCell.innerHTML = awards.join("<br />")

			row.appendChild(nameCell)
			row.appendChild(awardsCell)
			table.appendChild(row)
		}

		const slideDiv = document.createElement("div");	slideDiv.className = "slide"
		const bodyDiv = document.createElement("div");	bodyDiv.id = "body"
		bodyDiv.appendChild(table)
		slideDiv.appendChild(bodyDiv)

		return slideDiv
	}

	get allAwards() {
		return Object.values(this.awards).flat()
	}
}

function updateSlidePreviewScale() {
	const preview = document.getElementById("slides-display")
	const availableWidth = preview.clientWidth
	if (!availableWidth) return

	const denominator = Math.max(1, 1920 / availableWidth)
	document.querySelectorAll("#slides .slide").forEach(slide => {
		slide.style.setProperty("--debug-scale-denominator", denominator)
	})
}

window.addEventListener("resize", updateSlidePreviewScale)

function generateSlidesPDF(save = true) {
	const students = document.querySelectorAll("#students .student-card")
	const slidesContainer = document.getElementById("slides")
	if (slidesContainer.querySelectorAll(".slide")) { slidesContainer.querySelectorAll(".slide").forEach(slide => slide.remove()) }
	

	// Calculate maximum number of awards that can fit on a slide based on the table height in the slide and the font size and spacing
	const TABLE_FONT_SIZE_INCLUDING_SPACING = 55 + 10;
	const SLIDE_HEIGHT = 1080; const SLIDE_WIDTH = 1920
	const TABLE_HEIGHT = SLIDE_HEIGHT * 0.8; // 80% of slide height for table

	const maximumAwardsOnSlide = Math.floor(TABLE_HEIGHT / TABLE_FONT_SIZE_INCLUDING_SPACING) - 1;
	// This assumes that no awards spill over line. However, a buffer exists in the table height and a 1line buffer is subtracted.

	var currentSlide = new Slide();

	for (const s of Array.from(students)) {
		const studentName = s.getElementsByClassName("name")[0].value
		const awards = Array.from(s.getElementsByClassName("award")).map(a => a.value).filter(a => a)

		if (!studentName || awards.length === 0) {
			console.warn("Skipping student with no name or awards:", studentName, awards)
			continue
		}

		const slide = document.createElement("div")
		slide.className = "slide"

		const maxStudents = parseInt(document.getElementById("max").value, 10) || 4;
		if (
			(currentSlide.allAwards.length + awards.length > maximumAwardsOnSlide) ||
			(Object.keys(currentSlide.awards).length >= maxStudents)
		) {
			//add slide html to document && append to new slide instead
			slidesContainer.appendChild(currentSlide.html);
			currentSlide = new Slide();
		}

		currentSlide.awards[studentName] = awards;
	}
	slidesContainer.appendChild(currentSlide.html);
	updateSlidePreviewScale()
	
	
	const font = document.getElementById("font").value
	if (font) {
		document.querySelectorAll(".slide").forEach(slide => {
			slide.style.setProperty("--slide-font", font);
		});
	}

	const background = document.getElementById("background").files[0]
	if (background) {
		const reader = new FileReader();
		reader.onload = () => {
			const imageUrl = reader.result;

			document.querySelectorAll(".slide").forEach(slide => {
				slide.style.setProperty("--slide-background", `url("${imageUrl}")`);
			});
			if (save) {
				generatePDF();
			}
		};
		reader.readAsDataURL(background);
	} else {
		if (save) {
			generatePDF();
		}
	}
}

// export default generateSlidesPDF