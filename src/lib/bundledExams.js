// Bộ đề có sẵn trong mã nguồn (thư mục exams/). Trang quản trị tự thêm vào Firebase nếu còn thiếu.
import trialPython from "../../exams/python-trial.json";
import csb from "../../exams/csb-checkpoints.json";
import trialCs from "../../exams/cs-trial.json";
import ptb from "../../exams/ptb-checkpoints.json";
import gb from "../../exams/gb-checkpoints.json";
import more from "../../exams/more-checkpoints.json";
import ptjs from "../../exams/pt-js-checkpoints.json";
import scgmweb from "../../exams/trial-sc-gm-web.json";
import gmEasy from "../../exams/gm-easy-checkpoints.json";
import sasics from "../../exams/sa-si-cs-checkpoints.json";
import siMicrobit from "../../exams/si-microbit-checkpoints.json";
import easyAll from "../../exams/easy-checkpoints.json";

export const BUNDLED_EXAMS = [...trialPython, ...trialCs, ...csb, ...ptb, ...gb, ...more, ...ptjs, ...scgmweb, ...gmEasy, ...sasics, ...siMicrobit, ...easyAll];
